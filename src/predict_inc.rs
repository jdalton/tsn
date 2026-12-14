//! Prediction after inlining (docs/design-v2-ir.md §3.3.1): incremental, not a second whole-program solve.
//!
//! Inlining keeps the program's meaning; it only replaces calls in some functions (the changed ones) by copies of the
//! callees. The solved facts of the program before inlining (`Frozen`) therefore stay a sound starting point: every flow
//! node, escape and module variable fact still over-approximates what the new program does, as long as each copied
//! instruction is read as the instruction it copies. So
//!   - a site-making instruction of a copy is the site of the instruction it copies (`inline::Prov`; a guarded inline's
//!     fallback call is the original call), so that the copy's objects have the facts the original's had — unless that
//!     site escaped (it then says nothing): the copy gets a new site, whose facts start empty;
//!   - the module variables known initialized stay (a run of the new program is a run of the old one);
//!   - the changed functions' values are solved from scratch (that is where inlining pays: the copy sees the call's own
//!     arguments instead of the join over every caller), against the frozen facts of everything else;
//!   - what a changed function stores into a shared fact (a node, an escape, an unsealed site) is joined into it as in any
//!     solve. Normally the frozen fact already holds it (the copy's values are within the callee's: its parameters were the
//!     join over every call), and nothing outside the changed functions runs again; when it does not (a site the solve
//!     before inlining modeled differently, e.g. a lib method's own body behind `array_model`), the readers of the grown
//!     fact run again, as in the first solve: the facts only grow from a fixpoint of the old program, and the end is a
//!     fixpoint of the new one, so the result is sound either way. `[prof-v2]` reports how many facts grew.
//!
//! Cost ∝ the changed functions (plus what a grown fact reaches). The result depends on the program only (the worklist
//! order is fixed: changed functions in index order), not on the thread count.
//!
//! `TSN_V2_PREDICT_CHECK=1` (tools/v2-try.sh) checks that the result is a fixpoint of the new program (every function runs
//! again: no fact may change; `check`).
use super::*;
use crate::inline::Prov;

/// The solved state of a prediction, for `predict_again`.
pub struct Frozen {
    g: G<'static>,
}

/// The state without the borrow of the functions (`predict_again` puts the new functions in).
pub(super) fn freeze(g: G<'_>) -> Frozen {
    let G {
        opts,
        funcs: _,
        fidx,
        sites,
        site_at,
        fobj_site,
        keys,
        key_ix,
        nodes,
        nid,
        readers,
        site_nodes,
        vals,
        unread: _,
        args_local,
        fresh_cjs_gets,
        fresh_cjs_loads,
        cond_wraps,
        cond_wrap_sites,
        fproto_shared,
        tonly: _,
        in_getelem: _,
        copied_to,
        esc,
        fn_esc,
        unsealed,
        seal_keys,
        ro,
        ro_alias,
        num_keys,
        rets,
        ret_k,
        prog_strs,
        ek_gen,
        leak,
        integ,
        untracked_integ,
        ro_div,
        queue,
        queued,
        cur,
        initialized,
        escape_stack,
        def_known,
        proto_uses: _,
        proto_depth: _,
        cur_g: _,
        cur_gobjs: _,
        cur_gw_rt: _,
        sym_key,
        param_strs,
        dry,
        lit_arr,
        tup_len,
        tup_dirty,
        lib,
        cur_dst,
        brefs,
        used,
        cur_blk,
        reader_set,
        work,
        budget,
        grew,
        cls,
        ctr_scan: _,
        num_fields: _,
        assumed,
    } = g;
    // (inlining changes the blocks: the branch conditions are recomputed on each function's next evaluation)
    let brefs = vec![None; brefs.len()];
    let g = G {
        opts,
        funcs: &[],
        fidx,
        sites,
        site_at,
        fobj_site,
        keys,
        key_ix,
        nodes,
        nid,
        readers,
        site_nodes,
        vals,
        unread: Vec::new(),
        args_local,
        fresh_cjs_gets,
        fresh_cjs_loads,
        cond_wraps,
        cond_wrap_sites,
        fproto_shared,
        tonly: Vec::new(),
        in_getelem: false,
        copied_to,
        esc,
        fn_esc,
        unsealed,
        seal_keys,
        ro,
        ro_alias,
        num_keys,
        rets,
        ret_k,
        prog_strs,
        ek_gen,
        leak,
        integ,
        untracked_integ,
        ro_div,
        queue,
        queued,
        cur,
        initialized,
        escape_stack,
        def_known,
        proto_uses: FxHashMap::default(),
        proto_depth: 0,
        cur_g: false,
        cur_gobjs: Vec::new(),
        cur_gw_rt: false,
        sym_key,
        param_strs,
        dry,
        lit_arr,
        tup_len,
        tup_dirty,
        lib,
        cur_dst,
        brefs,
        used,
        cur_blk,
        reader_set,
        work,
        budget,
        grew,
        cls,
        ctr_scan: std::sync::OnceLock::new(),
        num_fields: std::sync::OnceLock::new(),
        assumed,
    };
    Frozen { g }
}

/// The predictions of `funcs`, the program `fz` was solved for after `inline::inline_program` (same functions in the same
/// order; `prov`: which changed and where their copies came from).
pub fn predict_again(funcs: &[mir::Func], inits: &[DeclId], fz: Frozen, prov: &Prov, opts: Opts, hints: &super::super::hints::Resolved) -> Predictions {
    let mut g: G = G { funcs, ..fz.g };
    g.unread = unread_values(funcs);
    let new_al: Vec<_> = funcs.iter().map(args_local_info).collect();
    for (fi, (old, now)) in g.args_local.clone().into_iter().zip(&new_al).enumerate() {
        if old.is_some() && now.is_none() {
            let e = g.read(NK::Param(fi as u32, funcs[fi].nparams));
            g.escape(&e);
        }
    }
    g.args_local = new_al;
    g.fresh_cjs_gets.retain(|&(fi, dst), _| {
        funcs.get(fi as usize).is_some_and(|f| f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| i.dst == dst && matches!(i.op, Op::GetProp(..))))
    });
    g.fresh_cjs_loads.retain(|&(fi, dst), _| {
        funcs.get(fi as usize).is_some_and(|f| f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| i.dst == dst && matches!(i.op, Op::LoadModVar(_))))
    });
    g.cond_wraps = funcs.iter().map(cond_wrap_of).collect();
    g.cond_wrap_sites.retain(|&(fi, _), _| !prov.changed[fi as usize]);
    assert_eq!(g.vals.len(), funcs.len(), "predict_again: not the program the facts were solved for");
    let (_, budget) = budget_of(funcs);
    g.work = 0;
    g.budget = budget;
    g.grew = 0;
    // the parameters are read-only again or not (predict_ro.rs: a changed function changes its callers' summaries too): a
    // site kept out of one that no longer is (or now reads a key the literal lacks) escapes after all
    (g.ro, g.ro_alias) = super::ro::ro_program(funcs, &g.fidx, opts);
    g.rets = super::ro::ret_params(funcs);
    g.ret_k = super::ro::ret_consts(funcs, &g.rets);
    for fi in 0..funcs.len() {
        let fi = fi as u32;
        let mut esc = Vec::new();
        let div: Vec<(u32, Vec<u32>)> = g.ro_div.iter().filter(|((df, _), _)| *df == fi).map(|(&(_, i), ss)| (i, ss.clone())).collect();
        for (i, ss) in div {
            for s in ss {
                let keep = match (g.ro[fi as usize].get(i as usize).cloned(), g.ro_lit(s).cloned()) {
                    (Some(Some(keys)), Some(lk)) => keys.iter().all(|k| k.starts_with('\0') || lk.contains(k) || g.inherited_obj(k).0 == AV::prim(P_UNDEF)),
                    (Some(Some(keys)), None) => g.ro_arr(s, &keys) || g.ro_inst(s, &keys),
                    _ => false,
                };
                if !keep {
                    esc.push(s);
                }
            }
        }
        for s in esc {
            g.escape(&AV::site(s));
        }
    }
    let changed: Vec<u32> = (0..funcs.len() as u32).filter(|&fi| prov.changed[fi as usize]).collect();
    let mut fresh = 0usize;
    for &fi in &changed {
        let f = &funcs[fi as usize];
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::FuncObj(d) = &i.op {
                if let Some(&t) = g.fidx.get(d)
                    && !g.fobj_site.contains_key(&t)
                {
                    let s = new_site(&mut g, SiteKind::Closure(t), false);
                    g.fobj_site.insert(t, s);
                    fresh += 1;
                }
                continue;
            }
            if let Some(o) = prov.origin(fi, i.dst)
                && o != (fi, i.dst)
            {
                class::copy_facts(&mut g, (fi, i.dst), o); // a copied class instruction: its original's static facts
            }
            let Some(k) = site_kind(&i.op, &g.fidx) else { continue };
            let s = match prov.origin(fi, i.dst).and_then(|o| g.site_at.get(&o).copied()) {
                // an escaped original says nothing about the copy (e.g. the arrays a lib method's body makes: the method
                // escaped, its body ran on unknown values): the copy gets its own site
                Some(s) if g.sites[s as usize] == k && !g.esc[s as usize] => s,
                _ => {
                    fresh += 1;
                    let s = new_site(&mut g, k, matches!(i.op, Op::NewArr(_)));
                    if let Op::NewArr(xs) = &i.op && xs.len() <= 4 {
                        g.tup_len.insert(s, xs.len() as u8);
                    }
                    s
                }
            };
            g.site_at.insert((fi, i.dst), s);
        }
        g.vals[fi as usize] = vec![AV::default(); f.tys.len()];
        g.used[fi as usize] = None;
    }
    for (fi, f) in funcs.iter().enumerate() {
        assert_eq!(g.vals[fi].len(), f.tys.len(), "predict_again: {} changed but is not marked changed", f.name);
    }
    // Single-caller / loop-inlined callees whose every call site was replaced by inlining are no longer reachable from
    // any entry point; clear their `This` node so `reach::never_called` marks them `dead_fn` instead of emitting and
    // auditing dead standalone copies.
    // Every driver entry point in `inits` (module inits AND CommonJS-as-ES-module wrappers whose `f.is_init` is false)
    // plus escaped / lib / closure-site functions must be seeded as roots.
    let mut live = vec![false; funcs.len()];
    let mut rwork: Vec<usize> = Vec::new();
    for d in inits {
        if let Some(&fi) = g.fidx.get(d)
            && !live[fi as usize]
        {
            live[fi as usize] = true;
            rwork.push(fi as usize);
        }
    }
    let has_closure_site: Vec<bool> = {
        let mut v = vec![false; funcs.len()];
        for &t in g.fobj_site.keys() {
            if let Some(slot) = v.get_mut(t as usize) {
                *slot = true;
            }
        }
        for sk in &g.sites {
            if let SiteKind::Closure(t) = sk
                && let Some(slot) = v.get_mut(*t as usize)
            {
                *slot = true;
            }
        }
        v
    };
    for (fi, f) in funcs.iter().enumerate() {
        if (f.is_init || g.fn_esc[fi] || g.lib.by_func.contains_key(&(fi as u32)) || has_closure_site[fi]) && !live[fi] {
            live[fi] = true;
            rwork.push(fi);
        }
    }
    while let Some(fi) = rwork.pop() {
        for b in &funcs[fi].blocks {
            for i in &b.insts {
                match &i.op {
                    Op::CallDirect(d, _) | Op::MakeClosure(d, _) | Op::FuncObj(d) => {
                        if let Some(&t) = g.fidx.get(d)
                            && !live[t as usize]
                        {
                            live[t as usize] = true;
                            rwork.push(t as usize);
                        }
                    }
                    Op::EvalMods(steps) => {
                        for st in steps {
                            if let Some(&t) = g.fidx.get(&st.func)
                                && !live[t as usize]
                            {
                                live[t as usize] = true;
                                rwork.push(t as usize);
                            }
                        }
                    }
                    _ => {}
                }
            }
        }
    }
    for (fi, &is_live) in live.iter().enumerate() {
        if !is_live && !has_closure_site[fi] {
            if let Some(&n) = g.nid.get(&NK::This(fi as u32)) {
                g.nodes[n as usize] = AV::default();
            }
        }
    }
    for &fi in changed.iter().rev() {
        g.enqueue(fi);
    }
    let ok = g.run();
    if crate::prof::on() {
        let size: usize = changed.iter().map(|&fi| funcs[fi as usize].blocks.iter().map(|b| b.insts.len() + 1).sum::<usize>()).sum();
        eprintln!(
            "[prof-v2] predict after inlining: {} changed functions ({size} MIR instructions, {fresh} new sites), {} instructions evaluated, {} facts grew",
            changed.len(),
            g.work,
            g.grew
        );
    }
    if !ok {
        return over_budget(&g, hints.ignored.clone());
    }
    if std::env::var("TSN_V2_PREDICT_CHECK").is_ok_and(|v| v == "1") {
        check(&mut g, funcs);
    }
    hinted_finish(g, opts, hints).1
}

fn new_site(g: &mut G, k: SiteKind, lit: bool) -> u32 {
    g.sites.push(k);
    g.esc.push(false);
    g.unsealed.push(false);
    g.leak.push(false);
    g.site_nodes.push(Vec::new());
    g.lit_arr.push(lit);
    g.sites.len() as u32 - 1
}

/// TSN_V2_PREDICT_CHECK: the incremental facts are a fixpoint of the program after inlining (every function runs again;
/// no node, escape, unsealed site or value may change). A fixpoint of transfer functions that are each sound is sound, which
/// is the whole claim. A from-scratch solve is no reference: it reaches the least fixpoint (transfer functions are strict in
/// "no value", hence monotone: predict.rs `eval`), the incremental solve a fixpoint above the old program's facts.
fn check(g: &mut G, funcs: &[mir::Func]) {
    let (vals, grew) = (g.vals.clone(), g.grew);
    g.solve();
    if g.grew != grew || g.vals != vals {
        let f = (0..funcs.len()).find(|&fi| g.vals[fi] != vals[fi]).map_or("(a flow node)", |fi| funcs[fi].name.as_str());
        panic!("v2: TSN_V2_PREDICT_CHECK: the incremental facts are not a fixpoint of the program after inlining ({} facts grew; first changed function: {f})", g.grew - grew);
    }
}

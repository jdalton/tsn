//! Module variables initialized before a closure can read them (w-v2inl; used by predict.rs `initialized_mod_vars`).
//!
//! A function `l` other than the module init loads module variable `d`. The init's store of `d` happens before `l` can run
//! when `l`'s function object is made only by the init (`MakeClosure(l)`, no other creator, no `FuncObj(l)` — a declaration
//! is hoisted) and every `MakeClosure(l)` of the init comes after a store of `d` on every path. That covers a closure
//! made after `let x = …` even when calls ran earlier in the init (so the store is not "early").
use super::*;

/// The functions whose objects are made by exactly one function, by `MakeClosure` only: function index → maker index.
pub(super) fn sole_makers(funcs: &[mir::Func], fidx: &FxHashMap<DeclId, u32>) -> FxHashMap<u32, u32> {
    let mut makers: FxHashMap<u32, Option<u32>> = FxHashMap::default();
    for (fi, f) in funcs.iter().enumerate() {
        for b in &f.blocks {
            for i in &b.insts {
                let (d, ok) = match &i.op {
                    Op::MakeClosure(d, _) => (d, true),
                    Op::FuncObj(d) => (d, false),
                    _ => continue,
                };
                let Some(&l) = fidx.get(d) else { continue };
                let e = makers.entry(l).or_insert(if ok { Some(fi as u32) } else { None });
                if !ok || *e != Some(fi as u32) {
                    *e = None;
                }
            }
        }
    }
    makers.into_iter().filter_map(|(l, m)| m.map(|m| (l, m))).collect()
}

/// Every `MakeClosure(l)` of the init `f` runs after a store of `d` (`at_entry`: early_stores' per-block must-sets).
pub(super) fn made_after_store(f: &mir::Func, at_entry: &[Option<FxHashSet<DeclId>>], d: DeclId, l: DeclId) -> bool {
    let mut any = false;
    for (bi, b) in f.blocks.iter().enumerate() {
        let Some(s) = &at_entry[bi] else { continue };
        let mut stored = s.contains(&d);
        for i in &b.insts {
            match &i.op {
                Op::StoreModVar(x, _) if *x == d => stored = true,
                Op::MakeClosure(x, _) if *x == l => {
                    if !stored {
                        return false;
                    }
                    any = true;
                }
                _ => {}
            }
        }
    }
    any
}

/// Per function: the first init (its place in the evaluation order) before whose end it can run. A function object or a direct call
/// comes from code that names the function (`MakeClosure`, `FuncObj`, `CallDirect`), so a function that nothing run so far names
/// cannot run, whatever the unknown calls do.
pub(super) fn first_named(funcs: &[mir::Func], fidx: &FxHashMap<DeclId, u32>, inits: &[DeclId]) -> Vec<u32> {
    let mut first = vec![u32::MAX; funcs.len()];
    for (k, id) in inits.iter().enumerate() {
        let mut st: Vec<u32> = fidx.get(id).copied().into_iter().collect();
        while let Some(x) = st.pop() {
            if first[x as usize] != u32::MAX {
                continue;
            }
            first[x as usize] = k as u32;
            st.extend(funcs[x as usize].blocks.iter().flat_map(|b| &b.insts).flat_map(|i| match &i.op {
                Op::MakeClosure(d, _) | Op::FuncObj(d) | Op::CallDirect(d, _) => fidx.get(d).copied().into_iter().collect::<Vec<_>>(),
                Op::EvalMods(steps) => steps.iter().filter_map(|s| fidx.get(&s.func).copied()).collect(),
                _ => Vec::new(),
            }));
        }
    }
    first
}

/// Adds what `from` reaches over `edges` to `seen`.
pub(super) fn reach(seen: &mut [bool], edges: &[Vec<u32>], from: u32) {
    let mut st = vec![from];
    while let Some(x) = st.pop() {
        if !std::mem::replace(&mut seen[x as usize], true) {
            st.extend(edges[x as usize].iter().copied());
        }
    }
}

/// The variables the init `f` has stored whenever it has returned (`at_entry`: early_stores'). A top-level await's init has not
/// finished when the next code runs: none.
pub(super) fn stored_at_return(f: &mir::Func, at_entry: &[Option<FxHashSet<DeclId>>]) -> FxHashSet<DeclId> {
    if is_gen(f) {
        return Default::default();
    }
    let mut out: Option<FxHashSet<DeclId>> = None;
    for (b, s) in f.blocks.iter().zip(at_entry) {
        if let (Term::Return(_), Some(s)) = (&b.term, s) {
            let mut s = s.clone();
            s.extend(b.insts.iter().filter_map(|i| if let Op::StoreModVar(d, _) = i.op { Some(d) } else { None }));
            out = Some(match out {
                None => s,
                Some(o) => o.intersection(&s).copied().collect(),
            });
        }
    }
    out.unwrap_or_default()
}

/// Conservatively add every function (or the virtual unknown-code node `nf`) that instruction `i` of function `fi`
/// may directly invoke at runtime. Used to check whether any code running in a module init before `StoreModVar(d)`
/// can reach a loader of `d`.
pub(super) fn inst_callees(g: &G, fi: u32, i: &mir::Inst, add: &mut impl FnMut(u32)) {
    let nf = g.funcs.len() as u32;
    let vals = &g.vals[fi as usize];
    let add_closures = |v: &AV, add: &mut dyn FnMut(u32)| {
        for &s in &v.objs {
            if let SiteKind::Closure(t) = g.sites[s as usize] {
                add(t);
            }
        }
    };
    let add_class_ctors = |g: &G, c0: u32, add: &mut dyn FnMut(u32)| {
        let mut c = c0;
        for _ in 0..32 {
            let Some(&(ct, _)) = g.cls.class.get(&c) else {
                add(nf);
                return;
            };
            add(ct);
            let Some(&n) = g.nid.get(&NK::Meta(c, 1)) else { return }; // PARENT = 1 in predict_class.rs
            let par = &g.nodes[n as usize];
            if par.is_empty() {
                return;
            }
            if par.top || par.prim & !P_UNDEF != 0 || par.objs.len() != 1 {
                add(nf);
                return;
            }
            c = par.objs[0];
        }
        add(nf);
    };
    match &i.op {
        Op::Const(_)
        | Op::Param(_)
        | Op::LoadModVar(_)
        | Op::StoreModVar(..)
        | Op::NewCell(_)
        | Op::LoadCell(_)
        | Op::StoreCell(..)
        | Op::EnvCell(_)
        | Op::EnvVal(_)
        | Op::MakeClosure(..)
        | Op::FuncObj(_)
        | Op::This
        | Op::NewTarget
        | Op::NewObj(..)
        | Op::NewArr(_)
        | Op::RegExpLit(..)
        | Op::Truthy(_)
        | Op::IsNullish(_)
        | Op::CatchValue
        | Op::ResumeKind
        | Op::ResumeVal
        | Op::TypeChk(..) => {}
        Op::Builtin(Builtin::ConsoleLog, _) => {}
        Op::CallDirect(d, _) => match g.fidx.get(d) {
            Some(&t) => add(t),
            None => add(nf),
        },
        Op::EvalMods(steps) => {
            for s in steps {
                match g.fidx.get(&s.func) {
                    Some(&t) => add(t),
                    None => add(nf),
                }
            }
        }
        Op::Construct(fv, args, _, _) => {
            for a in args {
                add_closures(&vals[*a as usize], add);
            }
            let fa = &vals[*fv as usize];
            if !fa.top && fa.prim & !P_UNDEF == 0 && !fa.objs.is_empty() && fa.objs.iter().all(|s| g.cls.class.contains_key(s)) {
                for &c in &fa.objs {
                    add_class_ctors(g, c, add);
                }
            } else {
                add_closures(fa, add);
                for &s in &fa.objs {
                    if g.cls.class.contains_key(&s) {
                        add_class_ctors(g, s, add);
                    } else if let Some(&(ct, _, _)) = g.cls.fctor.get(&s) {
                        add(ct);
                    }
                }
                add(nf);
            }
        }
        Op::Call(fv, _, args) => {
            let fa = &vals[*fv as usize];
            add_closures(fa, add);
            for a in args {
                add_closures(&vals[*a as usize], add);
            }
            if fa.top || vals[i.dst as usize].top || fa.prim != 0 || fa.objs.iter().any(|&s| !matches!(g.sites[s as usize], SiteKind::Closure(_))) {
                add(nf);
            }
        }
        Op::CallMethod(o, k, args, _) => {
            let oa = &vals[*o as usize];
            for a in args {
                add_closures(&vals[*a as usize], add);
            }
            for &s in &oa.objs {
                if let Some(&ki) = g.key_ix.get(k.as_str())
                    && let Some(&n) = g.nid.get(&NK::Field(s, ki))
                {
                    add_closures(&g.nodes[n as usize], add);
                }
                if let Some(&n) = g.nid.get(&NK::Dyn(s)) {
                    add_closures(&g.nodes[n as usize], add);
                }
            }
            let mut known_method = false;
            if let Some(mc) = class::method_cands(g, oa, k) {
                add_closures(&mc, add);
                if !mc.top && mc.prim == 0 && mc.objs.iter().all(|&s| matches!(g.sites[s as usize], SiteKind::Closure(_))) {
                    known_method = true;
                }
            }
            if oa.top || vals[i.dst as usize].top || oa.prim != 0 || !known_method {
                add(nf);
            }
        }
        Op::Bin(op, a, b) => {
            if matches!(op, BinOp::InstanceOf | BinOp::In) || !vals[*a as usize].primitive() || !vals[*b as usize].primitive() {
                add(nf);
            }
        }
        Op::Unary(op, a) => {
            if !matches!(op, UnOp::Not | UnOp::Typeof) && !vals[*a as usize].primitive() {
                add(nf);
            }
        }
        Op::ToNum(a) | Op::ToStr(a) => {
            if !vals[*a as usize].primitive() {
                add(nf);
            }
        }
        Op::GetProp(o, k) | Op::LoadMethod(o, k) => {
            let oa = &vals[*o as usize];
            let pure_len = k == "length"
                && !oa.top
                && ((oa.objs.is_empty() && oa.prim == P_STR)
                    || (oa.prim == 0 && !oa.objs.is_empty() && oa.objs.iter().all(|&s| matches!(g.sites[s as usize], SiteKind::Arr)))
                    || class::ta_len_intact(g, oa));
            let pure_lit = !oa.top
                && oa.prim == 0
                && !oa.objs.is_empty()
                && oa.objs.iter().all(|&s| !g.esc[s as usize] && matches!(&g.sites[s as usize], SiteKind::Obj(_, ks) if ks.iter().any(|x| x == k)));
            if !pure_len && !pure_lit {
                add(nf);
                let gname = format!("get {k}");
                for (gi, gf) in g.funcs.iter().enumerate() {
                    if matches!(gf.kind, FnKind::Method) && (gf.name == gname || gf.name == *k) {
                        add(gi as u32);
                    }
                }
            }
        }
        Op::SetProp(o, k, _) => {
            let oa = &vals[*o as usize];
            let pure_lit = !oa.top
                && oa.prim == 0
                && !oa.objs.is_empty()
                && oa.objs.iter().all(|&s| !g.esc[s as usize] && matches!(&g.sites[s as usize], SiteKind::Obj(_, ks) if ks.iter().any(|x| x == k)));
            if !pure_lit {
                add(nf);
                let sname = format!("set {k}");
                for (gi, gf) in g.funcs.iter().enumerate() {
                    if matches!(gf.kind, FnKind::Method) && (gf.name == sname || gf.name == *k) {
                        add(gi as u32);
                    }
                }
            }
        }
        Op::GetElem(o, k) => {
            let (oa, ka) = (&vals[*o as usize], &vals[*k as usize]);
            let pure_arr = !oa.top
                && oa.prim == 0
                && !oa.objs.is_empty()
                && ka.only_num()
                && oa.objs.iter().all(|&s| matches!(g.sites[s as usize], SiteKind::Arr) || g.cls.ta_elems.contains_key(&s));
            if !pure_arr {
                add(nf);
            }
        }
        Op::SetElem(o, k, v) => {
            let (oa, ka, va) = (&vals[*o as usize], &vals[*k as usize], &vals[*v as usize]);
            let pure_arr = !oa.top
                && oa.prim == 0
                && !oa.objs.is_empty()
                && ka.only_num()
                && oa.objs.iter().all(|&s| {
                    matches!(g.sites[s as usize], SiteKind::Arr) || (g.cls.ta_elems.contains_key(&s) && va.primitive())
                });
            if !pure_arr {
                add(nf);
            }
        }
        _ => add(nf),
    }
}

/// Functions reachable from any instruction in module init `ii` where module variable `d` is not yet definitely stored.
pub(super) fn reach_before_store(g: &G, ii: u32, at_entry: &[Option<FxHashSet<DeclId>>], d: DeclId, callees: &[Vec<u32>]) -> Vec<bool> {
    let f = &g.funcs[ii as usize];
    let mut seeds = Vec::new();
    let mut seed_seen = FxHashSet::default();
    for (bi, b) in f.blocks.iter().enumerate() {
        let Some(s) = &at_entry[bi] else { continue };
        let mut stored = s.contains(&d);
        for i in &b.insts {
            if !stored {
                inst_callees(g, ii, i, &mut |t| {
                    if seed_seen.insert(t) {
                        seeds.push(t);
                    }
                });
            }
            if let Op::StoreModVar(x, _) = i.op
                && x == d
            {
                stored = true;
            }
        }
    }
    let mut reached = vec![false; callees.len()];
    for s in seeds {
        reach(&mut reached, callees, s);
    }
    reached
}

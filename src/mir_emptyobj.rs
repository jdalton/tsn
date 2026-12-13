//! Shared immutable empty object literal `{}` (`TSN_V2_EMPTYOBJ=0` off; `IPred::EmptyRo`, `rt/tsn2_obj.h tsn2_empty_ro`).
//!
//! Functions with default options (`function f(x, opts = {})`, `function g({ a = 1, b = 2 } = {})`) allocate a fresh `{}`
//! on every call where the argument is omitted, even when the object is only read (property reads, destructuring, spread
//! source `{ ...opts }`, truthiness / nullish / typeof tests, or forwarded to read-only direct callees) and its identity is
//! never observed.
//!
//! When `Object.prototype` has no unknown accessors (`!preds.objproto_acc_all`, and no read key is in
//! `preds.objproto_acc_keys`, so no property read on `{}` can run a getter and observe `this`), any `NewObj([], [])` whose
//! value (and any `RequireObjectCoercible` / `TypeChk` / block-parameter alias it flows into) only reaches whitelisted
//! read-only, non-identity-observing operations — including proven direct callees whose corresponding parameter satisfies
//! the same whitelist (interprocedural greatest fixpoint) — is lowered to a load of the single GC-rooted empty plain object
//! `tsn2_empty_ro`.
//!
//! Default-deny: any write, delete, prototype change, identity comparison (`===`/`!==`/`Object.is` against a non-constant,
//! `==`/`!=` against anything other than `null`/`undefined`), Map/Set/WeakMap/WeakSet key, closure capture, return, throw,
//! yield, await, or non-proven call keeps a fresh allocation.
use super::hir::{BinOp, DeclId, FnKind, Prim, UnOp};
use super::mir::{self, Const, Func, Op, Term, ValId};
use super::predict::{FuncPred, IPred, Predictions};
use rustc_hash::{FxHashMap, FxHashSet};

pub fn on() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| std::env::var("TSN_V2_EMPTYOBJ").map_or(true, |v| v != "0"))
}

/// Exact proven direct callee of a call instruction (never a guarded fallback that could run unknown code).
/// Returns `(callee_id, receiver_if_any, preloaded_method_if_any, args)`.
fn direct_callee<'a>(i: &'a mir::Inst, fp: &FuncPred) -> Option<(DeclId, Option<ValId>, Option<ValId>, &'a [ValId])> {
    match (&i.op, fp.insts.get(&i.dst)) {
        (Op::CallDirect(d, args), _) => Some((*d, None, None, args.as_slice())),
        // DirectMaybe: callee is either exact closure `d` or a primitive (which throws TypeError without observing args).
        (Op::Call(_, this_v, args), Some(IPred::Direct(d) | IPred::DirectMaybe(d))) => Some((*d, Some(*this_v), None, args.as_slice())),
        (Op::CallMethod(recv, _, args, m), Some(IPred::Direct(d))) => Some((*d, Some(*recv), *m, args.as_slice())),
        _ => None,
    }
}

fn callee_fn_val(op: &Op) -> Option<ValId> {
    match op {
        Op::Call(fv, ..) => Some(*fv),
        _ => None,
    }
}

/// Propagate `seeds` forward through `RequireObjectCoercible`, `TypeChk`, and block parameters (including exception edges).
/// Returns `None` if an edge passes a tracked value into a target block without a matching parameter.
fn closure(f: &Func, seeds: &[ValId]) -> Option<FxHashSet<ValId>> {
    let mut set: FxHashSet<ValId> = seeds.iter().copied().collect();
    loop {
        let n = set.len();
        for b in &f.blocks {
            for i in &b.insts {
                match &i.op {
                    Op::Prim(Prim::RequireObjectCoercible, xs) if xs.len() == 1 && set.contains(&xs[0]) => {
                        set.insert(i.dst);
                    }
                    Op::TypeChk(x, _) if set.contains(x) => {
                        set.insert(i.dst);
                    }
                    _ => {}
                }
            }
            for (t, args) in mir::edges(b) {
                let ps = &f.blocks[t as usize].params;
                for (k, a) in args.iter().enumerate() {
                    if set.contains(a) {
                        let &p = ps.get(k)?;
                        set.insert(p);
                    }
                }
            }
        }
        if set.len() == n {
            break;
        }
    }
    Some(set)
}

/// Per-function map of primitive constants for equality checks.
fn const_kinds(f: &Func) -> FxHashMap<ValId, u8> {
    // 1 = null/undefined, 2 = bool/num/str
    let mut m = FxHashMap::default();
    for b in &f.blocks {
        for i in &b.insts {
            match &i.op {
                Op::Const(Const::Undef | Const::Null) => {
                    m.insert(i.dst, 1);
                }
                Op::Const(Const::Bool(_) | Const::Num(_) | Const::Str(_)) => {
                    m.insert(i.dst, 2);
                }
                _ => {}
            }
        }
    }
    m
}

/// Check whether every use of every value in `set` is strictly read-only and non-identity-observing.
fn check_set(
    f: &Func,
    fp: &FuncPred,
    set: &FxHashSet<ValId>,
    consts: &FxHashMap<ValId, u8>,
    acc_keys: &FxHashSet<String>,
    funcs: &[Func],
    fidx: &FxHashMap<DeclId, usize>,
    ro_noid: &[Vec<bool>],
) -> bool {
    for b in &f.blocks {
        for i in &b.insts {
            let ops = super::predict::operands(&i.op);
            if !ops.iter().any(|x| set.contains(x)) {
                continue;
            }
            let ok = match &i.op {
                Op::GetProp(o, k) => set.contains(o) && k != "__proto__" && !acc_keys.contains(k),
                Op::Truthy(o) | Op::IsNullish(o) | Op::Unary(UnOp::Not | UnOp::Typeof, o) => set.contains(o),
                Op::TypeChk(x, _) => set.contains(x),
                Op::Prim(Prim::RequireObjectCoercible, xs) => xs.len() == 1 && set.contains(&xs[0]),
                Op::Bin(BinOp::StrictEq | BinOp::StrictNe, a, b) => {
                    let (sa, sb) = (set.contains(a), set.contains(b));
                    (sa ^ sb) && consts.contains_key(if sa { b } else { a })
                }
                Op::Bin(BinOp::LooseEq | BinOp::LooseNe, a, b) => {
                    let (sa, sb) = (set.contains(a), set.contains(b));
                    (sa ^ sb) && consts.get(if sa { b } else { a }) == Some(&1)
                }
                Op::Bin(BinOp::In, k, o) => set.contains(o) && !set.contains(k),
                Op::Prim(Prim::CopyDataProperties, xs) => {
                    xs.len() >= 2 && set.contains(&xs[1]) && !set.contains(&xs[0]) && xs[2..].iter().all(|a| !set.contains(a))
                }
                _ => {
                    if let Some((cd, this_opt, m_opt, args)) = direct_callee(i, fp)
                        && callee_fn_val(&i.op).is_none_or(|fv| !set.contains(&fv))
                        && this_opt.is_none_or(|t| !set.contains(&t))
                        && m_opt.is_none_or(|m| !set.contains(&m))
                        && let Some(&cfi) = fidx.get(&cd)
                    {
                        let cf = &funcs[cfi];
                        let ok_kind = matches!(cf.kind, FnKind::Normal | FnKind::Arrow | FnKind::Method);
                        let nfixed = if cf.rest { cf.nparams.saturating_sub(1) } else { cf.nparams } as usize;
                        ok_kind
                            && args.iter().enumerate().all(|(j, a)| {
                                if !set.contains(a) {
                                    true
                                } else if j < nfixed {
                                    ro_noid[cfi][j]
                                } else {
                                    !cf.rest
                                }
                            })
                    } else {
                        false
                    }
                }
            };
            if !ok {
                return false;
            }
        }
        match &b.term {
            Term::Branch(c, ..) => {
                // branch condition is truthiness only; edge args already checked by `closure`
                let _ = c;
            }
            Term::Jump(..) | Term::Unreachable => {}
            Term::Return(x) | Term::Throw(x, ..) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } => {
                if set.contains(x) {
                    return false;
                }
            }
        }
    }
    true
}

/// Mark read-only, non-identity-observing, non-escaping `NewObj([], [])` sites with `IPred::EmptyRo`.
/// Returns `(sites_marked, functions_touched)`.
pub fn run(funcs: &[Func], preds: &mut Predictions) -> (usize, usize) {
    if !on() || preds.objproto_acc_all || preds.funcs.is_empty() {
        return (0, 0);
    }
    let fidx: FxHashMap<DeclId, usize> = funcs.iter().enumerate().map(|(i, f)| (f.id, i)).collect();
    let consts: Vec<FxHashMap<ValId, u8>> = funcs.iter().map(const_kinds).collect();

    // Precompute the local value closure for every fixed parameter of every function.
    let mut param_sets: Vec<Vec<Option<FxHashSet<ValId>>>> = Vec::with_capacity(funcs.len());
    let mut ro_noid: Vec<Vec<bool>> = Vec::with_capacity(funcs.len());
    for f in funcs {
        let nfixed = if f.rest { f.nparams.saturating_sub(1) } else { f.nparams } as usize;
        let has_pred = preds.funcs.contains_key(&f.id);
        let mut psets = Vec::with_capacity(nfixed);
        let mut flags = Vec::with_capacity(nfixed);
        for p in 0..nfixed {
            if !has_pred {
                psets.push(None);
                flags.push(false);
                continue;
            }
            let seeds: Vec<ValId> = f
                .blocks
                .iter()
                .flat_map(|b| b.insts.iter())
                .filter_map(|i| matches!(i.op, Op::Param(n) if n as usize == p).then_some(i.dst))
                .collect();
            if seeds.is_empty() {
                psets.push(Some(FxHashSet::default()));
                flags.push(true);
            } else {
                let s = closure(f, &seeds);
                flags.push(s.is_some());
                psets.push(s);
            }
        }
        param_sets.push(psets);
        ro_noid.push(flags);
    }

    // Greatest fixpoint: monotonically drop any (fi, p) whose uses violate the whitelist.
    loop {
        let mut changed = false;
        for (fi, f) in funcs.iter().enumerate() {
            let Some(fp) = preds.funcs.get(&f.id) else { continue };
            for p in 0..ro_noid[fi].len() {
                if !ro_noid[fi][p] {
                    continue;
                }
                let Some(set) = &param_sets[fi][p] else {
                    ro_noid[fi][p] = false;
                    changed = true;
                    continue;
                };
                if !set.is_empty() && !check_set(f, fp, set, &consts[fi], &preds.objproto_acc_keys, funcs, &fidx, &ro_noid) {
                    ro_noid[fi][p] = false;
                    changed = true;
                }
            }
        }
        if !changed {
            break;
        }
    }

    // Mark eligible empty object literals in each function.
    let mut marked: Vec<(DeclId, Vec<ValId>)> = Vec::new();
    for (fi, f) in funcs.iter().enumerate() {
        let Some(fp) = preds.funcs.get(&f.id) else { continue };
        let mut hits = Vec::new();
        for b in &f.blocks {
            for i in &b.insts {
                let Op::NewObj(keys, vals) = &i.op else { continue };
                if !keys.is_empty()
                    || !vals.is_empty()
                    || !matches!(i.exc, mir::Exc::None)
                    || fp.stack.contains_key(&i.dst)
                    || !matches!(fp.insts.get(&i.dst), None | Some(IPred::NewLit(_)))
                {
                    continue;
                }
                let Some(set) = closure(f, &[i.dst]) else { continue };
                if check_set(f, fp, &set, &consts[fi], &preds.objproto_acc_keys, funcs, &fidx, &ro_noid) {
                    hits.push(i.dst);
                }
            }
        }
        if !hits.is_empty() {
            marked.push((f.id, hits));
        }
    }
    let nf = marked.len();
    let mut ns = 0;
    let marked_map: FxHashMap<DeclId, &[ValId]> = marked.iter().map(|(id, hits)| (*id, hits.as_slice())).collect();
    for (id, hits) in &marked {
        if let Some(fp) = preds.funcs.get_mut(id) {
            for &v in hits {
                fp.insts.insert(v, IPred::EmptyRo);
                ns += 1;
            }
        }
    }
    for c in &mut preds.clones {
        if let Some(&hits) = marked_map.get(&c.orig) {
            for &v in hits {
                if !c.pred.stack.contains_key(&v) && matches!(c.pred.insts.get(&v), None | Some(IPred::NewLit(_))) {
                    c.pred.insts.insert(v, IPred::EmptyRo);
                }
            }
        }
    }
    (ns, nf)
}

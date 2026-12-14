//! Callback specialization (w-v2inl): a higher-order function too large to inline, called with a function made at the call
//! site (`big(xs, x => x * 3)`), gets a copy per callback set; the call site calls the copy (`CallDirect`). Predicted again,
//! the copy's callback parameter holds one function: its calls become direct calls with the callback's signature (unboxed
//! arguments and result, no argument array), and small callbacks are inlined into the copy by the inlining that follows.
//!
//! MIR semantics are unchanged: the copy is the same body under another id; a call is redirected only when its target is
//! proven to be the function (`CallDirect`, or a `Call` the predictions made `IPred::Direct` whose callee never reads `this`) and the
//! function captures nothing (the copy needs no closure environment).
//!
//! Only when it can pay: the function calls the parameter (followed through block parameters) at a call the predictions
//! could not make direct, and the call site would not inline the function anyway. Bounded: `MAX_PER_FN` copies per
//! function (further callback sets keep calling the original), `MAX_COPIES` in all, `MAX_ADDED` instructions in all.
//! Deterministic: callers in program order, call sites in block / instruction order.
use super::super::hir::{DeclId, FnKind, GenKind};
use super::super::mir::{Func, Op, ValId};
use super::super::predict::{IPred, Predictions};
use super::{for_each_edge_args, size, MAX_CALLEE_HO};
use rustc_hash::FxHashMap;

/// Largest function copied.
const MAX_FN: usize = 4000;
const MAX_PER_FN: usize = 4;
const MAX_COPIES: usize = 64;
const MAX_ADDED: usize = 60_000;

/// The parameter index a value always is (through block parameters every edge of which passes the same parameter).
fn param_roots(f: &Func) -> FxHashMap<ValId, u32> {
    let mut root: FxHashMap<ValId, u32> = FxHashMap::default();
    for b in &f.blocks {
        for i in &b.insts {
            if let Op::Param(n) = i.op {
                root.insert(i.dst, n);
            }
        }
    }
    // incoming values per block parameter
    let mut incoming: FxHashMap<ValId, Vec<ValId>> = FxHashMap::default();
    for b in &f.blocks {
        let mut b2 = b.clone();
        for_each_edge_args(&mut b2, &mut |t, args| {
            if let Some(tb) = f.blocks.get(t as usize) {
                for (p, a) in tb.params.iter().zip(args.iter()) {
                    incoming.entry(*p).or_default().push(*a);
                }
            }
        });
    }
    // optimistic fixpoint over block parameters (loops pass them around in cycles): None = no value seen yet, Some(Some(n)) =
    // always parameter n, Some(None) = something else
    let mut st: FxHashMap<ValId, Option<Option<u32>>> = incoming.keys().filter(|p| !root.contains_key(p)).map(|p| (*p, None)).collect();
    let mut changed = true;
    while changed {
        changed = false;
        let mut ps: Vec<ValId> = st.keys().copied().collect();
        ps.sort_unstable();
        for p in ps {
            let mut v: Option<Option<u32>> = None;
            for a in &incoming[&p] {
                let x = match root.get(a) {
                    Some(&n) => Some(Some(n)),
                    None => match st.get(a) {
                        Some(&x) => x,
                        None => Some(None), // an instruction's value
                    },
                };
                v = match (v, x) {
                    (v, None) => v,
                    (None, x) => x,
                    (Some(Some(m)), Some(Some(n))) if m == n => Some(Some(m)),
                    _ => Some(None),
                };
            }
            if st[&p] != v {
                st.insert(p, v);
                changed = true;
            }
        }
    }
    for (p, v) in st {
        if let Some(Some(n)) = v {
            root.insert(p, n);
        }
    }
    root
}

/// The parameters `f` calls at a call its predictions left generic.
fn called_params(funcs: &[Func], fi: usize, direct: &dyn Fn(&[Func], usize, ValId, ValId) -> Option<DeclId>) -> Vec<u32> {
    let f = &funcs[fi];
    let roots = param_roots(f);
    let mut out = Vec::new();
    for b in &f.blocks {
        for i in &b.insts {
            if let Op::Call(fv, _, _) = &i.op
                && direct(funcs, fi, i.dst, *fv).is_none()
                && let Some(&n) = roots.get(fv)
                && !out.contains(&n)
            {
                out.push(n);
            }
        }
    }
    out.sort_unstable();
    out
}

fn copyable(f: &Func) -> bool {
    f.gk == GenKind::None
        && !f.is_init
        && !f.rest
        && f.ncaptures == 0
        && matches!(f.kind, FnKind::Normal)
        && f.blocks.iter().all(|b| !matches!(b.term, super::Term::Yield { .. } | super::Term::Await { .. }))
        && size(f) > MAX_CALLEE_HO
        && size(f) <= MAX_FN
}

/// Make the copies and redirect the call sites. Returns (original, copy) per copy made.
pub fn specialize(funcs: &mut Vec<Func>, preds: &Predictions) -> Vec<(DeclId, DeclId)> {
    specialize_with(funcs, &|fs, fi, dst, _| match preds.funcs.get(&fs[fi].id).and_then(|p| p.insts.get(&dst)) {
        Some(IPred::Direct(d)) => Some(*d),
        _ => None,
    })
    .0
}

/// Same as `specialize`, using a direct-call query closure instead of a full `Predictions` table.
/// Also returns the sorted list of caller function indices whose MIR was modified.
pub fn specialize_with(funcs: &mut Vec<Func>, direct: &dyn Fn(&[Func], usize, ValId, ValId) -> Option<DeclId>) -> (Vec<(DeclId, DeclId)>, Vec<u32>) {
    // debugging aid: TSN_V2_CALLBACK_COPIES=0 makes none
    if std::env::var("TSN_V2_CALLBACK_COPIES").is_ok_and(|v| v == "0") {
        return (Vec::new(), Vec::new());
    }
    let mut fidx: FxHashMap<DeclId, usize> = FxHashMap::default();
    for (i, f) in funcs.iter().enumerate() {
        fidx.insert(f.id, i);
    }
    let mut called: FxHashMap<usize, Vec<u32>> = FxHashMap::default();
    // (function, callback per called parameter) → copy id
    let mut copies: FxHashMap<(usize, Vec<Option<DeclId>>), DeclId> = FxHashMap::default();
    let mut per_fn: FxHashMap<usize, usize> = FxHashMap::default();
    let mut made: Vec<(DeclId, DeclId)> = Vec::new();
    let mut changed_callers: Vec<u32> = Vec::new();
    let mut new_funcs: Vec<Func> = Vec::new();
    let mut added = 0usize;
    let n = funcs.len();
    for ci in 0..n {
        let mut def: FxHashMap<ValId, DeclId> = FxHashMap::default();
        for b in &funcs[ci].blocks {
            for i in &b.insts {
                if let Op::MakeClosure(d, _) | Op::FuncObj(d) = &i.op {
                    def.insert(i.dst, *d);
                }
            }
        }
        let mut redirect: Vec<(ValId, DeclId)> = Vec::new();
        for b in &funcs[ci].blocks {
            for i in &b.insts {
                let (d, args, call) = match &i.op {
                    Op::CallDirect(d, a) => (*d, a, false),
                    Op::Call(fv, _, a) => match direct(funcs, ci, i.dst, *fv) {
                        Some(d) => (d, a, true),
                        None => continue,
                    },
                    _ => continue,
                };
                let Some(&hi) = fidx.get(&d) else { continue };
                if hi == ci || !copyable(&funcs[hi]) {
                    continue;
                }
                // a `Call` passes a this value (a private method's receiver, ...) that a `CallDirect` would drop
                if call && funcs[hi].blocks.iter().any(|b| b.insts.iter().any(|i| matches!(i.op, Op::This))) {
                    continue;
                }
                let cp = called.entry(hi).or_insert_with(|| called_params(funcs, hi, direct)).clone();
                let key: Vec<Option<DeclId>> = cp.iter().map(|&k| args.get(k as usize).and_then(|a| def.get(a).copied())).collect();
                if key.iter().all(Option::is_none) {
                    continue;
                }
                let id = match copies.get(&(hi, key.clone())) {
                    Some(&id) => id,
                    None => {
                        let sz = size(&funcs[hi]);
                        let k = per_fn.entry(hi).or_insert(0);
                        if *k >= MAX_PER_FN || made.len() >= MAX_COPIES || added + sz > MAX_ADDED {
                            continue;
                        }
                        *k += 1;
                        added += sz;
                        let mut h = crate::driver::Fnv::new();
                        h.field(&funcs[hi].id.0.to_le_bytes()).field(b"callback-copy").field(format!("{key:?}").as_bytes());
                        let id = DeclId(u64::from_str_radix(&h.hex()[..16], 16).unwrap_or(0));
                        new_funcs.push(Func { id, ..funcs[hi].clone() });
                        made.push((funcs[hi].id, id));
                        copies.insert((hi, key), id);
                        id
                    }
                };
                redirect.push((i.dst, id));
            }
        }
        if redirect.is_empty() {
            continue;
        }
        changed_callers.push(ci as u32);
        let r: FxHashMap<ValId, DeclId> = redirect.into_iter().collect();
        for b in funcs[ci].blocks.iter_mut() {
            for i in b.insts.iter_mut() {
                if let Some(&id) = r.get(&i.dst) {
                    let args = match &i.op {
                        Op::CallDirect(_, a) | Op::Call(_, _, a) => a.clone(),
                        _ => continue,
                    };
                    i.op = Op::CallDirect(id, args);
                }
            }
        }
    }
    funcs.extend(new_funcs);
    (made, changed_callers)
}

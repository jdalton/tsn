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

//! Code the solve proves never runs (design-v2-ir.md §3.5(c)).
//!
//! The transfer functions are strict in "no value": an instruction one of whose operands has no abstract value is not
//! evaluated (predict.rs `eval`), and the solve is sound — every value a run computes is in its abstract value at the
//! fixpoint. Operands dominate their uses, so an instruction that runs has a value for each operand. Contrapositive: an
//! instruction with an empty operand never runs, nor does anything after it in its block (control reaches it in order),
//! and a block with an empty parameter is never entered. A function the solve never called (no `this` ever flowed into it:
//! every call flows one, an escaped function gets Top) and that never escaped is never run at all.
//! Only read after a complete solve: an exhausted budget gives no predictions at all (never an empty fact).
use super::*;

/// Per function: block → index of its first instruction that never runs (`insts.len()`: the terminator), for the blocks
/// that are entered; and the blocks that are never entered (an empty parameter, or reachable only through code that never
/// runs).
pub(super) fn unreached(f: &mir::Func, vals: &[AV]) -> (BTreeMap<u32, u32>, std::collections::BTreeSet<u32>) {
    let empty = |x: ValId| vals.get(x as usize).is_none_or(|a| a.is_empty());
    let n = f.blocks.len();
    // first position that never runs, per block (None: the whole block runs when entered)
    let mut cut: Vec<Option<u32>> = vec![None; n];
    for (bi, b) in f.blocks.iter().enumerate() {
        if b.params.iter().any(|&p| empty(p)) {
            cut[bi] = Some(0);
            continue;
        }
        if let Some(j) = b.insts.iter().position(|i| operands(&i.op).iter().any(|&x| empty(x))) {
            cut[bi] = Some(j as u32);
            continue;
        }
        let t_ops: Vec<ValId> = match &b.term {
            Term::Branch(c, ..) => vec![*c],
            Term::Return(x) | Term::Throw(x, ..) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } => vec![*x],
            _ => vec![],
        };
        let mut args: Vec<ValId> = t_ops;
        match &b.term {
            Term::Jump(_, a) => args.extend(a.iter().copied()),
            Term::Branch(_, _, ta, _, fa) => {
                args.extend(ta.iter().copied());
                args.extend(fa.iter().copied());
            }
            _ => {}
        }
        if args.iter().any(|&x| empty(x)) {
            cut[bi] = Some(b.insts.len() as u32);
        }
    }
    // reachability from the entry over the edges that can be taken: exception edges of the instructions that run, and
    // the terminator's edges when it runs
    let mut seen = vec![false; n];
    let mut work = vec![0usize];
    while let Some(bi) = work.pop() {
        if bi >= n || seen[bi] {
            continue;
        }
        seen[bi] = true;
        let b = &f.blocks[bi];
        let lim = cut[bi].map_or(b.insts.len(), |c| c as usize);
        for i in &b.insts[..lim.min(b.insts.len())] {
            if let mir::Exc::To(h, _) = &i.exc {
                work.push(*h as usize);
            }
        }
        if cut[bi].is_none() {
            let succ: Vec<u32> = match &b.term {
                Term::Jump(t, _) => vec![*t],
                Term::Branch(_, t, _, e, _) => vec![*t, *e],
                Term::Throw(_, mir::Exc::To(h, _), _) => vec![*h],
                Term::Yield { resume, .. } | Term::Await { resume, .. } => vec![*resume],
                _ => vec![],
            };
            work.extend(succ.into_iter().map(|t| t as usize));
        }
    }
    let mut traps = BTreeMap::new();
    let mut dead = std::collections::BTreeSet::new();
    for bi in 0..n {
        if !seen[bi] {
            dead.insert(bi as u32);
        } else if let Some(c) = cut[bi] {
            traps.insert(bi as u32, c);
        }
    }
    (traps, dead)
}

/// Function `fi` never runs: not a module init, never called (no `this` flowed into it) and never escaped.
pub(super) fn never_called(g: &G, fi: u32) -> bool {
    let f = &g.funcs[fi as usize];
    !f.is_init && !g.fn_esc[fi as usize] && !g.lib.by_func.contains_key(&fi) && g.nid.get(&NK::This(fi)).is_none_or(|&n| g.nodes[n as usize].is_empty())
}

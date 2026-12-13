//! Closures made where only one side of a branch reads them are made on that side (REPORT-v2mega round 4).
//! `this.#parts.map((p) => String(p))` with `map` inlined behind its guard (inline.rs: the method is the lib's map) makes the
//! callback's function object before the guard, and only the guard's other side, the generic call, reads it: minimatch's AST
//! `toString` / `toRegExpSource` allocated one per call (6 % of its samples in tsn2_closure_u, and the collections after).
//! A MakeClosure (an allocation, nothing else: its cells and captured values are read when it is called, not when it is made)
//! of a block ending in a branch moves to the start of the successor s when s's only predecessor is the block and s
//! dominates every block that reads the closure. Object and array literals on the heap the same way (TSN_V2_SINK=1: closures
//! only). A new function object per evaluation stays one per evaluation (s runs at
//! most once per run of the block); none is made where none is read. TSN_V2_SINK=0: off.
use super::lir::{LExc, LFunc, LOp, LTerm};

/// TSN_V2_SINK: 0 off, 1 closures only, 2 (the default) closures and literals on the heap (NewObj / NewArr / NewArrF / NewLit)
pub(crate) fn level() -> u8 {
    static L: std::sync::OnceLock<u8> = std::sync::OnceLock::new();
    *L.get_or_init(|| match std::env::var("TSN_V2_SINK").as_deref() {
        Ok("0") => 0,
        Ok("1") => 1,
        _ => 2,
    })
}

pub(crate) fn on() -> bool {
    level() > 0
}

/// an allocation and nothing else (operands are read when it runs; nothing it does is seen until something reads it)
fn sinkable(op: &LOp) -> bool {
    use super::lir_opt::OOp;
    match op {
        LOp::MakeClosure(..) => true,
        LOp::NewObj(..) | LOp::NewArr(_) | LOp::Opt(OOp::NewArrF(_)) | LOp::Opt(OOp::NewLit(_, _, _, None, _)) => level() >= 2,
        _ => false,
    }
}

/// immediate dominators (Cooper, Harvey, Kennedy) over the blocks reachable from block 0; None: unreachable
fn idoms(succ: &[Vec<usize>], preds: &[Vec<usize>]) -> Vec<Option<usize>> {
    let n = succ.len();
    // reverse postorder
    let mut order = Vec::with_capacity(n);
    let mut seen = vec![false; n];
    let mut stack: Vec<(usize, usize)> = vec![(0, 0)];
    seen[0] = true;
    while let Some(&mut (b, ref mut k)) = stack.last_mut() {
        if *k < succ[b].len() {
            let s = succ[b][*k];
            *k += 1;
            if !seen[s] {
                seen[s] = true;
                stack.push((s, 0));
            }
        } else {
            order.push(b);
            stack.pop();
        }
    }
    order.reverse();
    let mut rpo = vec![usize::MAX; n];
    for (i, &b) in order.iter().enumerate() {
        rpo[b] = i;
    }
    let mut idom: Vec<Option<usize>> = vec![None; n];
    idom[0] = Some(0);
    let mut changed = true;
    while changed {
        changed = false;
        for &b in order.iter().skip(1) {
            let mut new: Option<usize> = None;
            for &p in &preds[b] {
                if idom[p].is_none() {
                    continue;
                }
                new = Some(match new {
                    None => p,
                    Some(mut a) => {
                        let mut c = p;
                        while a != c {
                            while rpo[a] > rpo[c] {
                                a = idom[a].unwrap();
                            }
                            while rpo[c] > rpo[a] {
                                c = idom[c].unwrap();
                            }
                        }
                        a
                    }
                });
            }
            if new.is_some() && idom[b] != new {
                idom[b] = new;
                changed = true;
            }
        }
    }
    idom
}

fn dominates(idom: &[Option<usize>], a: usize, mut b: usize) -> bool {
    loop {
        if a == b {
            return true;
        }
        match idom[b] {
            Some(p) if p != b => b = p,
            _ => return false,
        }
    }
}

pub fn run(f: &mut LFunc) {
    if !on() || f.blocks.len() < 2 || !f.blocks.iter().any(|b| matches!(b.term, LTerm::Branch(..)) && b.insts.iter().any(|i| sinkable(&i.op))) {
        return;
    }
    let nb = f.blocks.len();
    let n = f.tys.len();
    let succ: Vec<Vec<usize>> = f.blocks.iter().map(|b| super::emit_c::succs(b).into_iter().map(|(t, _)| t as usize).collect()).collect();
    let mut preds = vec![Vec::new(); nb];
    for (b, ss) in succ.iter().enumerate() {
        for &s in ss {
            if !preds[s].contains(&b) {
                preds[s].push(b);
            }
        }
    }
    let idom = idoms(&succ, &preds);
    // the blocks that read each value (operands, edge arguments, terminators)
    let mut readers: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut us = Vec::new();
    for (bi, b) in f.blocks.iter().enumerate() {
        us.clear();
        for i in &b.insts {
            super::emit_gc::uses(f, &i.op, &mut us);
        }
        us.extend(super::emit_c::succs(b).into_iter().flat_map(|(_, a)| a).map(|v| v as usize));
        match &b.term {
            LTerm::Branch(v, ..) | LTerm::Return(v) | LTerm::Yield(v, _) | LTerm::Await(v, _) | LTerm::Throw(v, ..) => us.push(*v as usize),
            LTerm::Jump(..) | LTerm::Unreachable => {}
        }
        for &x in &us {
            if x < n && readers[x].last() != Some(&bi) {
                readers[x].push(bi);
            }
        }
    }
    for b in 0..nb {
        let LTerm::Branch(_, t, _, e, _) = f.blocks[b].term else { continue };
        let (t, e) = (t as usize, e as usize);
        if t == e || idom[b].is_none() {
            continue;
        }
        // from the last instruction back, so that closures moved to one side keep their order there
        let mut j = f.blocks[b].insts.len();
        while j > 0 {
            j -= 1;
            let i = &f.blocks[b].insts[j];
            if !sinkable(&i.op) || !matches!(i.exc, LExc::None) {
                continue;
            }
            let r = &readers[i.dst as usize];
            if r.is_empty() || r.contains(&b) {
                continue;
            }
            let Some(s) = [t, e].into_iter().find(|&s| preds[s] == [b] && r.iter().all(|&u| idom[u].is_some() && dominates(&idom, s, u))) else { continue };
            let inst = f.blocks[b].insts.remove(j);
            f.blocks[s].insts.insert(0, inst);
        }
    }
}

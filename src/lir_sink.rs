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

/// Boolean jump threading on LIR CFGs: collapses short-circuit `||` / `&&` trampoline blocks
/// (`if (c) goto b_t else goto b_e; b_t: jump j(c); j(p): if (p) goto T else goto F`) into direct
/// branches so `emit_c_switch` (and Forge) can turn `x === k1 || x === k2 || ...` chains into a
/// single switch / bitmask test and eliminate redundant jumps. Preserves SSA validity.
fn thread_bools(f: &mut LFunc) {
    let nb = f.blocks.len();
    if nb < 3 {
        return;
    }
    let mut const_bool: Vec<Option<bool>> = vec![None; f.tys.len()];
    for b in &f.blocks {
        for i in &b.insts {
            if let LOp::ConstBool(v) = i.op {
                const_bool[i.dst as usize] = Some(v);
            }
        }
    }
    let subst = |args: &[super::lir::LVal], p: super::lir::LVal, v: super::lir::LVal| -> Vec<super::lir::LVal> {
        args.iter().map(|&x| if x == p { v } else { x }).collect()
    };
    for _ in 0..16 {
        let mut changed = false;
        // Reachable blocks from 0 so dead trampoline blocks don't retain phantom uses of block params.
        let mut reach = vec![false; nb];
        let mut stack = vec![0usize];
        reach[0] = true;
        while let Some(u) = stack.pop() {
            for (s, _) in super::emit_c::succs(&f.blocks[u]) {
                let s = s as usize;
                if s < nb && !reach[s] {
                    reach[s] = true;
                    stack.push(s);
                }
            }
        }
        // Track whether each value is used in a reachable block other than the block that defines it as a param.
        let mut param_def: Vec<Option<usize>> = vec![None; f.tys.len()];
        for (bi, b) in f.blocks.iter().enumerate() {
            if reach[bi] {
                for &p in &b.params {
                    param_def[p as usize] = Some(bi);
                }
            }
        }
        let mut ext_use = vec![false; f.tys.len()];
        let mut mark_use = |bi: usize, v: super::lir::LVal| {
            if let Some(def_b) = param_def[v as usize] {
                if def_b != bi {
                    ext_use[v as usize] = true;
                }
            }
        };
        for (bi, b) in f.blocks.iter().enumerate() {
            if !reach[bi] {
                continue;
            }
            for i in &b.insts {
                for v in super::emit_c::operands(f, &i.op) {
                    mark_use(bi, v);
                }
                if let LExc::To(_, a) = &i.exc {
                    for &v in a {
                        mark_use(bi, v);
                    }
                }
            }
            match &b.term {
                LTerm::Jump(_, a) => a.iter().for_each(|&v| mark_use(bi, v)),
                LTerm::Branch(c, _, ta, _, ea) => {
                    mark_use(bi, *c);
                    ta.iter().for_each(|&v| mark_use(bi, v));
                    ea.iter().for_each(|&v| mark_use(bi, v));
                }
                LTerm::Return(v) | LTerm::Yield(v, _) | LTerm::Await(v, _) => mark_use(bi, *v),
                LTerm::Throw(v, e, _) => {
                    mark_use(bi, *v);
                    if let LExc::To(_, a) = e {
                        a.iter().for_each(|&v| mark_use(bi, v));
                    }
                }
                LTerm::Unreachable => {}
            }
        }
        // Snapshot block summaries (read-only view for this round).
        //  - EmptyJump(t, args): params=[], insts=[], term=Jump(t, args) with t != b
        //  - EmptyBranch(c, t, ta, e, ea): params=[], insts=[], term=Branch(c, t, ta, e, ea)
        //  - ParamBranch(p, t, ta, e, ea): params=[p], insts=[], term=Branch(p, t, ta, e, ea), p unused outside b
        enum Info {
            None,
            EmptyJump(u32, Vec<super::lir::LVal>),
            EmptyBranch(super::lir::LVal, u32, Vec<super::lir::LVal>, u32, Vec<super::lir::LVal>),
            ParamBranch(super::lir::LVal, u32, Vec<super::lir::LVal>, u32, Vec<super::lir::LVal>),
        }
        let info: Vec<Info> = f
            .blocks
            .iter()
            .enumerate()
            .map(|(bi, b)| {
                if bi == 0 || !reach[bi] || !b.insts.is_empty() {
                    return Info::None;
                }
                match (&b.params[..], &b.term) {
                    ([], LTerm::Jump(t, a)) if *t as usize != bi => Info::EmptyJump(*t, a.clone()),
                    ([], LTerm::Branch(c, t, ta, e, ea)) if *t as usize != bi && *e as usize != bi => {
                        Info::EmptyBranch(*c, *t, ta.clone(), *e, ea.clone())
                    }
                    ([p], LTerm::Branch(c, t, ta, e, ea))
                        if c == p && !ext_use[*p as usize] && *t as usize != bi && *e as usize != bi =>
                    {
                        Info::ParamBranch(*p, *t, ta.clone(), *e, ea.clone())
                    }
                    _ => Info::None,
                }
            })
            .collect();

        for bi in 0..nb {
            if !reach[bi] {
                continue;
            }
            let term = f.blocks[bi].term.clone();
            let new_term = match term {
                LTerm::Jump(t, ref a) => match &info[t as usize] {
                    Info::EmptyJump(t2, a2) if a.is_empty() && *t2 as usize != bi => Some(LTerm::Jump(*t2, a2.clone())),
                    Info::EmptyBranch(c, t2, ta, e2, ea) if a.is_empty() && *t2 as usize != bi && *e2 as usize != bi => {
                        Some(LTerm::Branch(*c, *t2, ta.clone(), *e2, ea.clone()))
                    }
                    Info::ParamBranch(p, t2, ta, e2, ea) if a.len() == 1 && *t2 as usize != bi && *e2 as usize != bi => {
                        let arg = a[0];
                        match const_bool[arg as usize] {
                            Some(true) => Some(LTerm::Jump(*t2, subst(ta, *p, arg))),
                            Some(false) => Some(LTerm::Jump(*e2, subst(ea, *p, arg))),
                            None => Some(LTerm::Branch(arg, *t2, subst(ta, *p, arg), *e2, subst(ea, *p, arg))),
                        }
                    }
                    _ => None,
                },
                LTerm::Branch(c, mut t, mut ta, mut e, mut ea) => {
                    let mut c_changed = false;
                    // True edge
                    match &info[t as usize] {
                        Info::EmptyJump(t2, a2) if ta.is_empty() => {
                            t = *t2;
                            ta = a2.clone();
                            c_changed = true;
                        }
                        Info::EmptyBranch(c2, t2, ta2, _, _) if ta.is_empty() && *c2 == c => {
                            t = *t2;
                            ta = ta2.clone();
                            c_changed = true;
                        }
                        Info::ParamBranch(p, t2, ta2, _, _) if ta.len() == 1 && ta[0] == c => {
                            t = *t2;
                            ta = subst(ta2, *p, c);
                            c_changed = true;
                        }
                        Info::ParamBranch(p, t2, ta2, e2, ea2) if ta.len() == 1 => {
                            if let Some(bv) = const_bool[ta[0] as usize] {
                                let arg = ta[0];
                                if bv {
                                    t = *t2;
                                    ta = subst(ta2, *p, arg);
                                } else {
                                    t = *e2;
                                    ta = subst(ea2, *p, arg);
                                }
                                c_changed = true;
                            }
                        }
                        _ => {}
                    }
                    // False edge
                    match &info[e as usize] {
                        Info::EmptyJump(e2, a2) if ea.is_empty() => {
                            e = *e2;
                            ea = a2.clone();
                            c_changed = true;
                        }
                        Info::EmptyBranch(c2, _, _, e2, ea2) if ea.is_empty() && *c2 == c => {
                            e = *e2;
                            ea = ea2.clone();
                            c_changed = true;
                        }
                        Info::ParamBranch(p, _, _, e2, ea2) if ea.len() == 1 && ea[0] == c => {
                            e = *e2;
                            ea = subst(ea2, *p, c);
                            c_changed = true;
                        }
                        Info::ParamBranch(p, t2, ta2, e2, ea2) if ea.len() == 1 => {
                            if let Some(bv) = const_bool[ea[0] as usize] {
                                let arg = ea[0];
                                if bv {
                                    e = *t2;
                                    ea = subst(ta2, *p, arg);
                                } else {
                                    e = *e2;
                                    ea = subst(ea2, *p, arg);
                                }
                                c_changed = true;
                            }
                        }
                        _ => {}
                    }
                    if c_changed { Some(LTerm::Branch(c, t, ta, e, ea)) } else { None }
                }
                _ => None,
            };
            if let Some(nt) = new_term {
                f.blocks[bi].term = nt;
                changed = true;
            }
        }
        if !changed {
            break;
        }
    }
}

pub fn run(f: &mut LFunc) {
    thread_bools(f);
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

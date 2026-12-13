//! Module variables that only their module's init function reads and writes (top-level `let` / `const` no closure captures)
//! become SSA values of the init: the predictions (integer ranges, element facts) and the loop copies (emit_c_fast.rs) see
//! them like a function's own variables. Runs on MIR, before the predictions.
//!
//! Only a variable stored before every load on every path: the init may be entered twice (its evaluated guard), and a load
//! before the first store reads what the variable held then. Not in async inits (top-level await).
use super::hir::{DeclId, GenKind};
use super::inline::{for_each_edge_args, replace_uses};
use super::mir::{self, Const, Func, MTy, Op, ValId};
use rustc_hash::{FxHashMap, FxHashSet};

/// blocks × variables above which an init is left alone
const MAX: usize = 4_000_000;

pub fn run(funcs: &mut [Func]) {
    let mut users: FxHashMap<DeclId, Option<usize>> = FxHashMap::default(); // None: more than one function
    for (fi, f) in funcs.iter().enumerate() {
        for i in f.blocks.iter().flat_map(|b| &b.insts) {
            if let Op::LoadModVar(d) | Op::StoreModVar(d, _) = i.op {
                let e = users.entry(d).or_insert(Some(fi));
                if *e != Some(fi) {
                    *e = None;
                }
            } else if let Op::EvalMods(steps) = &i.op {
                for s in steps {
                    users.insert(s.flag, None);
                }
            }
        }
    }
    let mut by_func: FxHashMap<usize, Vec<DeclId>> = FxHashMap::default();
    for (d, u) in users {
        if let Some(fi) = u
            && funcs[fi].is_init
            && funcs[fi].gk == GenKind::None
        {
            by_func.entry(fi).or_default().push(d);
        }
    }
    for (fi, mut vars) in by_func {
        vars.sort();
        let f = &mut funcs[fi];
        if f.blocks.len() * vars.len() <= MAX {
            promote(f, &vars);
        }
    }
}

fn promote(f: &mut Func, vars: &[DeclId]) {
    let n = f.blocks.len();
    let ix: FxHashMap<DeclId, usize> = vars.iter().enumerate().map(|(k, d)| (*d, k)).collect();
    // reverse postorder, incoming edges
    let mut order = Vec::new();
    let mut seen = vec![false; n];
    let succ = |f: &Func, b: usize| -> Vec<usize> { mir::edges(&f.blocks[b]).iter().map(|e| e.0 as usize).collect() };
    let mut stack = vec![(0usize, succ(f, 0), 0usize)];
    seen[0] = true;
    while let Some((b, ss, k)) = stack.last_mut() {
        if *k < ss.len() {
            let t = ss[*k];
            *k += 1;
            if !seen[t] {
                seen[t] = true;
                let x = succ(f, t);
                stack.push((t, x, 0));
            }
        } else {
            order.push(*b);
            stack.pop();
        }
    }
    order.reverse();
    let mut nin = vec![0usize; n];
    let mut exc_in = vec![false; n];
    nin[0] = 1;
    for &b in &order {
        for t in succ(f, b) {
            nin[t] += 1;
        }
        for i in &f.blocks[b].insts {
            if let mir::Exc::To(h, _) = &i.exc {
                exc_in[*h as usize] = true;
            }
        }
    }
    if nin[0] > 1 {
        return; // the entry block cannot get arguments
    }
    // the variables surely stored where a block starts (None: not reached yet); a load of another one excludes it
    let mut out_of: FxHashSet<usize> = FxHashSet::default();
    let mut at: Vec<Option<Vec<bool>>> = vec![None; n];
    at[0] = Some(vec![false; vars.len()]);
    loop {
        let mut changed = false;
        for &b in &order {
            let Some(mut cur) = at[b].clone() else { continue };
            let mut meet = |t: usize, cur: &[bool]| match &mut at[t] {
                None => {
                    at[t] = Some(cur.to_vec());
                    changed = true;
                }
                Some(x) => {
                    for (a, c) in x.iter_mut().zip(cur) {
                        if *a && !*c {
                            *a = false;
                            changed = true;
                        }
                    }
                }
            };
            for i in &f.blocks[b].insts {
                if let mir::Exc::To(h, _) = &i.exc {
                    meet(*h as usize, &cur);
                }
                if let Op::StoreModVar(d, _) = &i.op
                    && let Some(&k) = ix.get(d)
                {
                    cur[k] = true;
                }
            }
            let exc = f.blocks[b].insts.iter().filter(|i| matches!(i.exc, mir::Exc::To(..))).count();
            let es: Vec<usize> = succ(f, b);
            for &t in &es[..es.len() - exc] {
                meet(t, &cur);
            }
        }
        if !changed {
            break;
        }
    }
    for &b in &order {
        let mut cur = at[b].clone().unwrap();
        for i in &f.blocks[b].insts {
            match &i.op {
                Op::StoreModVar(d, _) if ix.contains_key(d) => cur[ix[d]] = true,
                Op::LoadModVar(d) if ix.contains_key(d) && !cur[ix[d]] => {
                    out_of.insert(ix[d]);
                }
                _ => {}
            }
        }
    }
    // (an unreachable block keeps its operations: its variables stay variables)
    for (b, bl) in f.blocks.iter().enumerate() {
        if !seen[b] {
            for i in &bl.insts {
                if let Op::LoadModVar(d) | Op::StoreModVar(d, _) = &i.op
                    && let Some(&k) = ix.get(d)
                {
                    out_of.insert(k);
                }
            }
        }
    }
    if out_of.len() == vars.len() {
        return;
    }
    // live at the start of a block
    let mut live: Vec<Vec<bool>> = vec![vec![false; vars.len()]; n];
    loop {
        let mut changed = false;
        for &b in order.iter().rev() {
            let mut l = vec![false; vars.len()];
            let es = succ(f, b);
            let exc: Vec<usize> = f.blocks[b].insts.iter().filter_map(|i| if let mir::Exc::To(h, _) = &i.exc { Some(*h as usize) } else { None }).collect();
            for &t in &es[..es.len() - exc.len()] {
                l.iter_mut().zip(&live[t]).for_each(|(a, c)| *a |= *c);
            }
            for i in f.blocks[b].insts.iter().rev() {
                match &i.op {
                    Op::StoreModVar(d, _) if ix.contains_key(d) => l[ix[d]] = false,
                    Op::LoadModVar(d) if ix.contains_key(d) => l[ix[d]] = true,
                    _ => {}
                }
                if let mir::Exc::To(h, _) = &i.exc {
                    l.iter_mut().zip(&live[*h as usize]).for_each(|(a, c)| *a |= *c);
                }
            }
            if l != live[b] {
                live[b] = l;
                changed = true;
            }
        }
        if !changed {
            break;
        }
    }
    // parameters where ways meet (every one its own value: inline.rs simplify_phis removes those that are not needed)
    let mut params: Vec<Vec<usize>> = vec![Vec::new(); n];
    let mut inval: Vec<Option<Vec<Option<ValId>>>> = vec![None; n];
    inval[0] = Some(vec![None; vars.len()]);
    for &b in &order {
        if b != 0 && (nin[b] > 1 || exc_in[b]) {
            let mut v = vec![None; vars.len()];
            for k in 0..vars.len() {
                if live[b][k] && !out_of.contains(&k) {
                    let p = f.tys.len() as ValId;
                    f.tys.push(MTy::V);
                    f.blocks[b].params.push(p);
                    params[b].push(k);
                    v[k] = Some(p);
                }
            }
            inval[b] = Some(v);
        }
    }
    let mut repl: FxHashMap<ValId, ValId> = FxHashMap::default();
    for &b in &order {
        // (one way in: it comes earlier in this order)
        let mut cur = inval[b].clone().unwrap();
        let mut insts = std::mem::take(&mut f.blocks[b].insts);
        for i in insts.iter_mut() {
            if let mir::Exc::To(h, a) = &mut i.exc {
                a.extend(params[*h as usize].iter().map(|&k| cur[k].unwrap()));
            }
            match &i.op {
                Op::StoreModVar(d, v) if ix.contains_key(d) && !out_of.contains(&ix[d]) => {
                    cur[ix[d]] = Some(*v);
                    i.op = Op::Const(Const::Undef);
                }
                Op::LoadModVar(d) if ix.contains_key(d) && !out_of.contains(&ix[d]) => {
                    repl.insert(i.dst, cur[ix[d]].unwrap());
                    i.op = Op::Const(Const::Undef);
                }
                _ => {}
            }
        }
        // (a load's result is replaced below; a store has none, its instruction stays as a constant)
        insts.retain(|i| !repl.contains_key(&i.dst));
        // the terminator's edges (the instructions' are done above)
        let term = &mut f.blocks[b];
        for_each_edge_args(term, &mut |t, a| a.extend(params[t as usize].iter().map(|&k| cur[k].unwrap())));
        for (t, _) in mir::edges(term) {
            if inval[t as usize].is_none() {
                inval[t as usize] = Some(cur.clone());
            }
        }
        term.insts = insts;
    }
    replace_uses(f, &repl);
}

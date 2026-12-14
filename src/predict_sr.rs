//! Scalar replacement through a merge (w-v2inl): object literals that flow only into one block parameter — the shape an
//! inlined `return { … }` from several places leaves — share one set of locals with that parameter.
//!
//! A group is a block parameter `p` and the literals `n` passed to it, when
//!   - every edge into p's block passes a literal at p's position, all with the same keys;
//!   - each literal has no other use (no instruction operand, no other edge / return / throw);
//!   - p is only the receiver of [[Get]] / [[Set]] of those keys (never stored, passed, returned);
//!   - no use of p can run after a literal of the group without p's block being entered again in between (then the locals
//!     always hold the object p names: two objects of a group are never alive at once).
//! Marks: `SrNew` on each literal and on p, `SrField(slot)` on p's accesses; lir_opt::start gives the group one set of locals.
use super::*;

/// Find the groups of `f` (literals not already scalar-replaced) and record them in `insts`. Returns how many.
pub(super) fn sr_phis(f: &mir::Func, uses: &FxHashMap<ValId, Vec<(&Op, ValId)>>, insts: &mut BTreeMap<ValId, IPred>) -> usize {
    if f.blocks.iter().all(|b| b.params.is_empty()) {
        return 0;
    }
    let nb = f.blocks.len();
    // definitions: value → (block, index) of its instruction
    let mut def: FxHashMap<ValId, (usize, usize)> = FxHashMap::default();
    for (bi, b) in f.blocks.iter().enumerate() {
        for (k, i) in b.insts.iter().enumerate() {
            def.insert(i.dst, (bi, k));
        }
    }
    // every terminator / exception-edge use of a value: Some((target block, position)) for an edge argument, None otherwise
    let mut tuses: FxHashMap<ValId, Vec<Option<(usize, usize)>>> = FxHashMap::default();
    let mut preds: Vec<Vec<usize>> = vec![Vec::new(); nb];
    for (bi, b) in f.blocks.iter().enumerate() {
        match &b.term {
            Term::Branch(c, ..) => tuses.entry(*c).or_default().push(None),
            Term::Return(x) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } | Term::Throw(x, ..) => tuses.entry(*x).or_default().push(None),
            _ => {}
        }
        for (t, args) in mir::edges(b) {
            preds[t as usize].push(bi);
            for (k, &a) in args.iter().enumerate() {
                tuses.entry(a).or_default().push(Some((t as usize, k)));
            }
        }
    }
    let succs = |bi: usize| -> Vec<usize> { mir::edges(&f.blocks[bi]).into_iter().map(|(t, _)| t as usize).collect() };
    let lit_keys = |v: ValId| -> Option<Vec<String>> {
        let &(bi, k) = def.get(&v)?;
        match &f.blocks[bi].insts[k].op {
            Op::NewObj(keys, vals) if !keys.is_empty() && keys.len() <= 32 && !vals.contains(&v) && !insts.contains_key(&v) => {
                let mut dk: Vec<String> = Vec::new();
                for k in keys {
                    if !dk.contains(k) {
                        dk.push(k.clone());
                    }
                }
                Some(dk)
            }
            _ => None,
        }
    };
    let mut found: Vec<(ValId, Vec<ValId>, Vec<String>)> = Vec::new();
    for (pb, b) in f.blocks.iter().enumerate() {
        'param: for (pos, &p) in b.params.iter().enumerate() {
            if preds[pb].is_empty() || tuses.contains_key(&p) {
                continue;
            }
            // the incoming values
            let mut lits: Vec<ValId> = Vec::new();
            let mut keys: Option<Vec<String>> = None;
            for &q in &preds[pb] {
                for (t, args) in mir::edges(&f.blocks[q]) {
                    if t as usize != pb {
                        continue;
                    }
                    let a = args[pos];
                    let Some(k) = lit_keys(a) else { continue 'param };
                    if keys.as_ref().is_some_and(|x| *x != k) || uses.contains_key(&a) || tuses.get(&a).is_none_or(|u| u.len() != 1) {
                        continue 'param;
                    }
                    keys = Some(k);
                    if !lits.contains(&a) {
                        lits.push(a);
                    }
                }
            }
            let Some(keys) = keys else { continue };
            // p: only the receiver of [[Get]]/[[Set]] of its keys
            let pu = uses.get(&p).map(|v| v.as_slice()).unwrap_or(&[]);
            let ok = pu.iter().all(|(op, _)| match op {
                Op::GetProp(o, k) => *o == p && keys.contains(k),
                Op::SetProp(o, k, v) => *o == p && *v != p && keys.contains(k),
                _ => false,
            });
            if !ok {
                continue;
            }
            // blocks with a use of p (and the instruction index of each use)
            let mut use_at: FxHashMap<usize, Vec<usize>> = FxHashMap::default();
            for (_, d) in pu {
                let (ub, uk) = def[d];
                use_at.entry(ub).or_default().push(uk);
            }
            // no use of p reachable from a literal without re-entering p's block
            for &n in &lits {
                let (nbk, nk) = def[&n];
                if use_at.get(&nbk).is_some_and(|ks| ks.iter().any(|&k| k > nk)) {
                    continue 'param;
                }
                let mut seen = vec![false; nb];
                let mut work: Vec<usize> = succs(nbk);
                while let Some(x) = work.pop() {
                    if x == pb || seen[x] {
                        continue;
                    }
                    seen[x] = true;
                    if use_at.contains_key(&x) {
                        continue 'param;
                    }
                    work.extend(succs(x));
                }
            }
            found.push((p, lits, keys));
        }
    }
    for (p, lits, keys) in &found {
        for n in lits {
            insts.insert(*n, IPred::SrNew);
        }
        insts.insert(*p, IPred::SrNew);
        for (op, d) in uses.get(p).map(|v| v.as_slice()).unwrap_or(&[]) {
            if let Op::GetProp(_, k) | Op::SetProp(_, k, _) = op {
                insts.insert(*d, IPred::SrField(keys.iter().position(|x| x == k).unwrap() as u32));
            }
        }
    }
    found.len()
}

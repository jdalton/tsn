//! Captured variables that cannot change once a closure has them are captured by value (design §3: a captured variable is
//! a cell when it is written). Whole program, on the MIR as built (before predictions and inlining: they see the values
//! flow — predict.rs reads `EnvVal(k)` from the slot's node as it does `EnvCell(k)`, inlining puts the closure's argument
//! for either); a pure function of the MIR.
//!
//! The MIR builder gives every captured variable a cell (`NewCell` in the function that declares it, `EnvCell(k)` in the
//! functions that capture it). A cell `c` made in F is *fixed* when
//!   - F uses it only as the cell of LoadCell / StoreCell and as an argument of MakeClosure (not as a value, not passed
//!     along an edge to a block parameter, not handed to anything else);
//!   - F has at most one StoreCell into it, which cannot run twice for the same cell (no loop around it that does not
//!     make the cell again);
//!   - every function capturing it only loads it (slot k of G is read-only: G's `EnvCell(k)` values are only loaded);
//! so its contents are its initial value until the one store, and that store's value after it. A `MakeClosure` that the
//! store dominates (or any, without a store) sees the final value. Slot k of G is captured by value when every
//! `MakeClosure(G, ..)` of the program passes a fixed cell there that way: those sites pass the value, G reads it with
//! `EnvVal(k)` (its environment slot holds the value; the closure's `vmask` tells the collector). A cell no closure has any
//! more is then mir_cells.rs's to remove (it runs next).
//!
//! Not touched: module init functions (modeval.rs evaluates them; their closures may be static data with cell pointers)
//! and the functions they make closures of; cells passed along edges (generators keep trivial block parameters); slots
//! from 32 on (`vmask` has 32 bits).
//!
//! Dominance with exception edges: an instruction in block B that may throw before the store leaves B before the store,
//! so the store dominates a block X ≠ B only when B dominates X and no instruction of B before the store has a handler edge.
use super::hir::DeclId;
use super::mir::{self, Exc, Func, Op, Term, ValId};
use rayon::prelude::*;
use rustc_hash::{FxHashMap, FxHashSet};

/// statistics (TSN_V2_STATS): cells, fixed cells, slots by value, closure sites passing a value
#[derive(Default, Debug)]
pub struct Stats {
    pub cells: usize,
    pub fixed: usize,
    pub slots: usize,
    pub sites: usize,
}

/// Position of an instruction: (block, index).
type Pos = (usize, usize);

struct Dom {
    idom: Vec<Option<usize>>,
    /// first instruction index of each block with a handler edge (usize::MAX: none)
    first_exc: Vec<usize>,
}

impl Dom {
    fn new(f: &Func) -> Dom {
        let n = f.blocks.len();
        let mut preds: Vec<Vec<usize>> = vec![Vec::new(); n];
        for (b, blk) in f.blocks.iter().enumerate() {
            for (t, _) in mir::edges(blk) {
                preds[t as usize].push(b);
            }
        }
        // reverse postorder from the entry
        let mut order = Vec::with_capacity(n);
        let mut seen = vec![false; n];
        let mut st: Vec<(usize, usize)> = vec![(0, 0)];
        seen[0] = true;
        while let Some(&mut (b, ref mut k)) = st.last_mut() {
            let succ: Vec<usize> = mir::edges(&f.blocks[b]).into_iter().map(|(t, _)| t as usize).collect();
            if *k < succ.len() {
                let t = succ[*k];
                *k += 1;
                if !seen[t] {
                    seen[t] = true;
                    st.push((t, 0));
                }
            } else {
                order.push(b);
                st.pop();
            }
        }
        order.reverse();
        let mut rpo = vec![usize::MAX; n];
        for (i, &b) in order.iter().enumerate() {
            rpo[b] = i;
        }
        let mut idom: Vec<Option<usize>> = vec![None; n];
        idom[0] = Some(0);
        loop {
            let mut changed = false;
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
            if !changed {
                break;
            }
        }
        let first_exc = f.blocks.iter().map(|b| b.insts.iter().position(|i| matches!(i.exc, Exc::To(..))).unwrap_or(usize::MAX)).collect();
        Dom { idom, first_exc }
    }

    /// Does the instruction at `s` run before the one at `x` on every path from the entry to `x`?
    fn dominates(&self, s: Pos, x: Pos) -> bool {
        if s.0 == x.0 {
            return s.1 < x.1;
        }
        if self.first_exc[s.0] < s.1 || self.idom[x.0].is_none() {
            return false;
        }
        let mut b = x.0;
        while let Some(d) = self.idom[b] {
            if d == b {
                return false; // the entry
            }
            if d == s.0 {
                return true;
            }
            b = d;
        }
        false
    }
}

/// The values every edge argument list names (terminators and handler edges).
fn edge_args(f: &Func) -> FxHashSet<ValId> {
    let mut s = FxHashSet::default();
    for b in &f.blocks {
        for (_, a) in mir::edges(b) {
            s.extend(a.iter().copied());
        }
        match &b.term {
            Term::Branch(c, ..) => {
                s.insert(*c);
            }
            Term::Return(v) | Term::Throw(v, _, _) | Term::Yield { val: v, .. } | Term::Await { val: v, .. } => {
                s.insert(*v);
            }
            _ => {}
        }
    }
    s
}

/// Read-only environment slots of `f`: slot k's EnvCell values are only the cells of loads, or handed on to a closure made
/// in `f` whose slot is a candidate to hold the value (`cand`: a nested capture, `() => () => x`; the inner closure then
/// gets the value too).
fn ro_slots(f: &Func, cand: &FxHashSet<(DeclId, usize)>) -> Vec<bool> {
    let mut ro = vec![true; f.ncaptures as usize];
    let mut slot: FxHashMap<ValId, usize> = FxHashMap::default();
    for b in &f.blocks {
        for i in &b.insts {
            if let Op::EnvCell(k) = i.op {
                slot.insert(i.dst, k as usize);
            }
        }
    }
    if slot.is_empty() {
        return ro;
    }
    for v in edge_args(f) {
        if let Some(&k) = slot.get(&v) {
            ro[k] = false;
        }
    }
    for b in &f.blocks {
        for i in &b.insts {
            if matches!(i.op, Op::LoadCell(_)) {
                continue;
            }
            if let Op::MakeClosure(d, args) = &i.op {
                for (m, a) in args.iter().enumerate() {
                    if let Some(&k) = slot.get(a)
                        && !cand.contains(&(*d, m))
                    {
                        ro[k] = false;
                    }
                }
                continue;
            }
            for v in super::predict::operands(&i.op) {
                if let Some(&k) = slot.get(&v) {
                    ro[k] = false;
                }
            }
        }
    }
    ro
}

/// The slot whose EnvCell value `v` is in `f`, by value id.
fn env_cells(f: &Func) -> FxHashMap<ValId, usize> {
    let mut slot = FxHashMap::default();
    for b in &f.blocks {
        for i in &b.insts {
            if let Op::EnvCell(k) = i.op {
                slot.insert(i.dst, k as usize);
            }
        }
    }
    slot
}

/// A cell of one function and what it is used for.
struct Cell {
    def: Pos,
    init: ValId,
    store: Option<(Pos, ValId)>,
}

/// The fixed cells of `f` (see the module comment), by value id.
fn fixed_cells(f: &Func, ro: &FxHashMap<DeclId, Vec<bool>>) -> (usize, FxHashMap<ValId, Cell>) {
    let mut cells: FxHashMap<ValId, Cell> = FxHashMap::default();
    for (bi, b) in f.blocks.iter().enumerate() {
        for (ii, i) in b.insts.iter().enumerate() {
            if let Op::NewCell(x) = i.op {
                cells.insert(i.dst, Cell { def: (bi, ii), init: x, store: None });
            }
        }
    }
    let n = cells.len();
    if n == 0 {
        return (0, cells);
    }
    let mut bad: FxHashSet<ValId> = edge_args(f).into_iter().filter(|v| cells.contains_key(v)).collect();
    for (bi, b) in f.blocks.iter().enumerate() {
        for (ii, i) in b.insts.iter().enumerate() {
            match &i.op {
                Op::NewCell(_) => {}
                Op::LoadCell(_) => {}
                Op::StoreCell(c, v) => {
                    if cells.contains_key(v) {
                        bad.insert(*v);
                    }
                    if let Some(x) = cells.get_mut(c) {
                        if x.store.is_some() {
                            bad.insert(*c);
                        } else {
                            x.store = Some(((bi, ii), *v));
                        }
                    }
                }
                Op::MakeClosure(d, args) => {
                    for (k, a) in args.iter().enumerate() {
                        if cells.contains_key(a) && !ro.get(d).and_then(|r| r.get(k)).copied().unwrap_or(false) {
                            bad.insert(*a);
                        }
                    }
                }
                op => {
                    for v in super::predict::operands(op) {
                        if cells.contains_key(&v) {
                            bad.insert(v);
                        }
                    }
                }
            }
        }
    }
    cells.retain(|c, x| !bad.contains(c) && !x.store.is_some_and(|(s, _)| store_repeats(f, x.def, s)));
    (n, cells)
}

/// Can the store at `s` run again for the same cell (a loop around it that does not make the cell again)? Then it is
/// not the cell's last store. Blocks reached from `s`'s block, not through the block making the cell (when nothing in that
/// block before the NewCell can leave it); back at `s`'s block: again (unless the cell is made in it before the store).
fn store_repeats(f: &Func, def: Pos, s: Pos) -> bool {
    if def.0 == s.0 && def.1 < s.1 {
        return false;
    }
    let blocks_def = !f.blocks[def.0].insts[..def.1].iter().any(|i| matches!(i.exc, Exc::To(..)));
    let mut seen = vec![false; f.blocks.len()];
    let mut work: Vec<usize> = mir::edges(&f.blocks[s.0]).into_iter().map(|(t, _)| t as usize).collect();
    while let Some(b) = work.pop() {
        if b == s.0 {
            return true;
        }
        if seen[b] || (b == def.0 && blocks_def) {
            continue;
        }
        seen[b] = true;
        work.extend(mir::edges(&f.blocks[b]).into_iter().map(|(t, _)| t as usize));
    }
    false
}

/// Is slot `k` in a by-value mask? Slots from 32 on never are (a plain `mask >> k` with k >= 32 wraps in a release build:
/// slot 33 took slot 1's decision, REPORT-v2gc2 "capval off").
fn bit(mask: u32, k: usize) -> bool {
    k < 32 && mask >> k & 1 != 0
}

/// The value a closure made at `at` sees in the fixed cell `c`, if it is the final one.
fn value_at(dom: &Dom, c: &Cell, at: Pos) -> Option<ValId> {
    match c.store {
        None => Some(c.init),
        Some((s, v)) => dom.dominates(s, at).then_some(v),
    }
}

pub fn run(funcs: &mut [Func]) -> Stats {
    let mut st = Stats::default();
    let init_made: FxHashSet<DeclId> = funcs
        .iter()
        .filter(|f| f.is_init)
        .flat_map(|f| f.blocks.iter().flat_map(|b| b.insts.iter()))
        .filter_map(|i| if let Op::MakeClosure(d, _) = &i.op { Some(*d) } else { None })
        .collect();
    let open = |f: &Func| f.ncaptures > 0 && !f.is_init && !init_made.contains(&f.id);
    let doms: Vec<Option<Dom>> = funcs
        .par_iter()
        .map(|f| {
            if f.is_init {
                return None;
            }
            let (mut has_cell, mut has_mc) = (false, false);
            for b in &f.blocks {
                for i in &b.insts {
                    match i.op {
                        Op::NewCell(_) => has_cell = true,
                        Op::MakeClosure(..) => has_mc = true,
                        _ => {}
                    }
                    if has_cell && has_mc {
                        return Some(Dom::new(f));
                    }
                }
            }
            None
        })
        .collect();
    let envs: Vec<FxHashMap<ValId, usize>> = funcs.par_iter().map(env_cells).collect();
    // Slot k of G is by value when every `MakeClosure(G, ..)` passes there a fixed cell's final value, or (a nested
    // capture) the EnvCell value of a slot by value of the function making the closure, and G only loads the slot or hands
    // it on that way. Optimistic: every slot starts as a candidate, and a candidate that fails either test drops out until
    // none does (each round drops at least one, or stops).
    let mut cand: FxHashSet<(DeclId, usize)> =
        funcs.iter().filter(|f| open(f)).flat_map(|f| (0..(f.ncaptures as usize).min(32)).map(move |k| (f.id, k))).collect();
    let (ro, per) = loop {
        let ro: FxHashMap<DeclId, Vec<bool>> = funcs.par_iter().filter(|f| open(f)).map(|f| (f.id, ro_slots(f, &cand))).collect();
        // per function: its fixed cells; per (callee, slot): every site passes a final value
        let per_res: Vec<(Option<FxHashMap<ValId, Cell>>, Vec<((DeclId, usize), bool)>)> = funcs
            .par_iter()
            .enumerate()
            .map(|(fi, f)| {
                let mut local_ok: Vec<((DeclId, usize), bool)> = Vec::new();
                if f.is_init {
                    for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
                        if let Op::MakeClosure(d, args) = &i.op {
                            for k in 0..args.len() {
                                local_ok.push(((*d, k), false));
                            }
                        }
                    }
                    return (None, local_ok);
                }
                let (_, cells) = fixed_cells(f, &ro);
                let dom = doms[fi].as_ref();
                let fro = ro.get(&f.id);
                for (bi, b) in f.blocks.iter().enumerate() {
                    for (ii, i) in b.insts.iter().enumerate() {
                        if let Op::MakeClosure(d, args) = &i.op {
                            for (k, a) in args.iter().enumerate() {
                                let good = k < 32
                                    && (cells.get(a).is_some_and(|c| value_at(dom.expect("capval: dom for cell+closure fn"), c, (bi, ii)).is_some())
                                        || envs[fi].get(a).is_some_and(|&j| cand.contains(&(f.id, j)) && fro.is_some_and(|r| r[j])));
                                local_ok.push(((*d, k), good));
                            }
                        }
                    }
                }
                (Some(cells), local_ok)
            })
            .collect();
        let mut per: Vec<Option<FxHashMap<ValId, Cell>>> = Vec::with_capacity(funcs.len());
        let mut ok: FxHashMap<(DeclId, usize), bool> = FxHashMap::default();
        for (cells, local_ok) in per_res {
            per.push(cells);
            for (key, good) in local_ok {
                let e = ok.entry(key).or_insert(true);
                *e = *e && good;
            }
        }
        let next: FxHashSet<(DeclId, usize)> =
            cand.iter().copied().filter(|&(d, k)| ok.get(&(d, k)).copied().unwrap_or(false) && ro.get(&d).is_some_and(|r| r[k])).collect();
        if next.len() == cand.len() {
            break (ro, per);
        }
        cand = next;
    };
    let _ = ro;
    for (f, p) in funcs.iter().zip(&per) {
        if let Some(cells) = p {
            st.fixed += cells.len();
            st.cells += f.blocks.iter().flat_map(|b| b.insts.iter()).filter(|i| matches!(i.op, Op::NewCell(_))).count();
        }
    }
    let by_val: FxHashMap<DeclId, u32> = {
        let mut m: FxHashMap<DeclId, u32> = FxHashMap::default();
        for &(d, k) in &cand {
            *m.entry(d).or_insert(0) |= 1 << k;
        }
        m
    };
    st.slots = by_val.values().map(|m| m.count_ones() as usize).sum();
    if by_val.is_empty() {
        return st;
    }
    for ((f, p), dom) in funcs.iter_mut().zip(per).zip(doms) {
        // the creating side first: MakeClosure passes the value (the positions in `cells` and `dom` are those before the
        // callee side below removes instructions)
        if let (Some(cells), Some(dom)) = (p, dom) {
            for (bi, b) in f.blocks.iter_mut().enumerate() {
                for (ii, i) in b.insts.iter_mut().enumerate() {
                    if let Op::MakeClosure(d, args) = &mut i.op {
                        let mask = by_val.get(d).copied().unwrap_or(0);
                        for (k, a) in args.iter_mut().enumerate() {
                            let Some(c) = cells.get(a) else { continue };
                            if bit(mask, k) {
                                *a = value_at(&dom, c, (bi, ii)).expect("capval: a slot by value with a site that has no final value");
                                st.sites += 1;
                            }
                        }
                    }
                }
            }
        }
        // the callee side: loads of a slot by value read the environment slot itself
        if let Some(&mask) = by_val.get(&f.id) {
            let mut slot: FxHashMap<ValId, u32> = FxHashMap::default();
            for b in &f.blocks {
                for i in &b.insts {
                    if let Op::EnvCell(k) = i.op
                        && bit(mask, k as usize)
                    {
                        slot.insert(i.dst, k);
                    }
                }
            }
            // (an EnvCell value handed on to a closure, a nested capture: the slot's value itself, EnvVal in place)
            let handed: FxHashSet<ValId> = f
                .blocks
                .iter()
                .flat_map(|b| b.insts.iter())
                .filter_map(|i| if let Op::MakeClosure(_, args) = &i.op { Some(args.iter().copied().filter(|a| slot.contains_key(a))) } else { None })
                .flatten()
                .collect();
            for &h in &handed {
                f.tys[h as usize] = mir::MTy::V; // (a value now, not a cell)
            }
            for b in f.blocks.iter_mut() {
                b.insts.retain(|i| !slot.contains_key(&i.dst) || handed.contains(&i.dst));
                for i in b.insts.iter_mut() {
                    if let Op::EnvCell(k) = i.op
                        && handed.contains(&i.dst)
                    {
                        i.op = Op::EnvVal(k);
                        continue;
                    }
                    if let Op::LoadCell(c) = i.op
                        && let Some(&k) = slot.get(&c)
                    {
                        i.op = Op::EnvVal(k);
                    }
                }
            }
        }
    }
    st
}


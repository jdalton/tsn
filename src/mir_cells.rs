//! Captured variables that keep their value (`const`, a parameter nobody assigns to): in the function that makes the cell, a load is
//! the value itself. A cell whose loads all went and that no closure has goes too.
//!
//! A cell `c` made by NewCell(x) in `f`, used only by loads, stores and closures, none of which (nor the closures made in them
//! that get the cell in turn) stores into it:
//!   - no store in `f`: every load is x;
//!   - one store of y in `f`: a load the store dominates is y. (The cell's creation dominates both, so every way from the creation to
//!     the load passes the store: a later cell of a loop has its own store before the load.)
//!
//! Pure function of the program's MIR. Before the predictions (driver.rs) and on what inlining made (inline.rs: the cells an inlined
//! closure reads are the caller's).
use super::hir::{DeclId, GenKind};
use super::mir::{self, Func, Op, Term, ValId};
use super::predict;
use rustc_hash::{FxHashMap, FxHashSet};

/// Per function and captured cell: its code, or a closure made there, may store into the cell.
pub struct Stores(FxHashMap<DeclId, Vec<bool>>);

impl Stores {
    pub fn new(funcs: &[Func]) -> Stores {
        let mut m: FxHashMap<DeclId, Vec<bool>> = FxHashMap::default();
        let mut passes: Vec<((DeclId, u32), (DeclId, usize))> = Vec::new(); // (the function's cell, where its closures get it)
        for f in funcs {
            let env: FxHashMap<ValId, u32> = f.blocks.iter().flat_map(|b| &b.insts).filter_map(|i| if let Op::EnvCell(n) = i.op { Some((i.dst, n)) } else { None }).collect();
            let n = env.values().map(|n| *n as usize + 1).max().unwrap_or(0).max(f.ncaptures as usize);
            let mut st = vec![false; n];
            each_use(f, &mut |v, u| {
                if let Some(&n) = env.get(&v) {
                    match u {
                        Use::Load(_) => {}
                        Use::Closure(d, k) => passes.push(((f.id, n), (d, k))),
                        Use::Store(..) | Use::Other => st[n as usize] = true,
                    }
                }
            });
            m.insert(f.id, st);
        }
        loop {
            let mut changed = false;
            for ((f, n), (d, k)) in &passes {
                if m.get(d).is_none_or(|s| s.get(*k).copied().unwrap_or(true)) {
                    let s = &mut m.get_mut(f).unwrap()[*n as usize];
                    changed |= !std::mem::replace(s, true);
                }
            }
            if !changed {
                return Stores(m);
            }
        }
    }
    fn any(&self, d: &DeclId, k: usize) -> bool {
        self.0.get(d).is_none_or(|s| s.get(k).copied().unwrap_or(true))
    }
}

enum Use {
    /// the value loaded
    Load(ValId),
    /// the value stored, and where
    Store(ValId, (usize, usize)),
    /// the k-th cell of a closure of the function
    Closure(DeclId, usize),
    Other,
}

fn each_use(f: &Func, g: &mut dyn FnMut(ValId, Use)) {
    for (bi, b) in f.blocks.iter().enumerate() {
        for (k, i) in b.insts.iter().enumerate() {
            match &i.op {
                Op::LoadCell(c) => g(*c, Use::Load(i.dst)),
                Op::StoreCell(c, x) => {
                    g(*c, Use::Store(*x, (bi, k)));
                    g(*x, Use::Other);
                }
                Op::MakeClosure(d, cs) => cs.iter().enumerate().for_each(|(k, c)| g(*c, Use::Closure(*d, k))),
                op => predict::operands(op).into_iter().for_each(|x| g(x, Use::Other)),
            }
        }
        for (_, a) in mir::edges(b) {
            a.iter().for_each(|x| g(*x, Use::Other));
        }
        if let Term::Branch(x, ..) | Term::Return(x) | Term::Throw(x, ..) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } = &b.term {
            g(*x, Use::Other);
        }
    }
}

#[derive(Default)]
struct Cell {
    init: ValId,
    loads: Vec<ValId>,
    stores: Vec<(ValId, (usize, usize))>,
    captured: bool,
    other: bool,
}

pub fn run(f: &mut Func, st: &Stores) {
    // (generators and async functions too when cells are not passed along edges: inline.rs simplify_cell_phis ran, and a
    // value used after a suspension is kept in the frame like any other; TSN_V2_CELLS_GEN=0 skips them as before)
    if f.gk != GenKind::None && std::env::var("TSN_V2_CELLS_GEN").as_deref() == Ok("0") {
        return;
    }
    let mut cells: FxHashMap<ValId, Cell> = FxHashMap::default();
    let mut at: FxHashMap<ValId, (usize, usize)> = FxHashMap::default(); // (of the loads)
    for (bi, b) in f.blocks.iter().enumerate() {
        for (k, i) in b.insts.iter().enumerate() {
            match i.op {
                Op::NewCell(x) => {
                    cells.insert(i.dst, Cell { init: x, ..Default::default() });
                }
                Op::LoadCell(_) => {
                    at.insert(i.dst, (bi, k));
                }
                _ => {}
            }
        }
    }
    if cells.is_empty() {
        return;
    }
    each_use(f, &mut |v, u| {
        let Some(c) = cells.get_mut(&v) else { return };
        match u {
            Use::Load(d) => c.loads.push(d),
            Use::Store(x, p) => c.stores.push((x, p)),
            Use::Closure(d, k) => {
                c.captured = true;
                c.other |= st.any(&d, k);
            }
            Use::Other => c.other = true,
        }
    });
    let dom = predict::Dom::new(f);
    let mut value: FxHashMap<ValId, ValId> = FxHashMap::default();
    let mut dead: FxHashSet<ValId> = FxHashSet::default();
    for (c, x) in &cells {
        if x.other {
            continue;
        }
        let of = |d: &ValId| match x.stores[..] {
            [] => Some(x.init),
            [(y, s)] => {
                let l = at[d];
                (if l.0 == s.0 { s.1 < l.1 } else { dom.dominates(s.0, l.0) }).then_some(y)
            }
            _ => None,
        };
        let known: Vec<(ValId, ValId)> = x.loads.iter().filter_map(|d| of(d).map(|y| (*d, y))).collect();
        if known.len() == x.loads.len() && !x.captured {
            dead.insert(*c);
        }
        value.extend(known);
    }
    for b in &mut f.blocks {
        b.insts.retain(|i| match &i.op {
            Op::LoadCell(_) => !value.contains_key(&i.dst),
            Op::NewCell(_) => !dead.contains(&i.dst),
            Op::StoreCell(c, _) => !dead.contains(c),
            _ => true,
        });
    }
    super::inline::replace_uses(f, &value);
}

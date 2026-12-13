//! Clean-up after inlining (w-v2inl): what an inlined callee left behind about a function value made in the caller.
//!
//! The lib's array methods check `typeof callbackfn !== "function"` and report a non-callable with the value; once the
//! callback's calls are inlined, those checks are the closure's only uses. Folding them (the value is a `MakeClosure` /
//! `FuncObj` of this function: always a function) leaves the closure unused, and removing it takes its environment —
//! the caller's cells — out of the program, so the predictions no longer see the original callback body read and write
//! the caller's objects.
use super::*;

/// `typeof f` of a function made here → "function"; `===` / `!==` of two string constants → a boolean; a branch on a
/// boolean constant → a jump (the dead arm is emptied by `clear_unreachable`).
pub(super) fn known_functions(f: &mut Func) {
    let mut def: FxHashMap<ValId, Op> = FxHashMap::default();
    for b in &f.blocks {
        for i in &b.insts {
            if matches!(i.op, Op::MakeClosure(..) | Op::FuncObj(_) | Op::Const(_)) {
                def.insert(i.dst, i.op.clone());
            }
        }
    }
    for b in &mut f.blocks {
        for i in &mut b.insts {
            let new = match &i.op {
                Op::Unary(super::super::hir::UnOp::Typeof, x) if matches!(def.get(x), Some(Op::MakeClosure(..) | Op::FuncObj(_))) => Some(Const::Str("function".into())),
                Op::Bin(op @ (BinOp::StrictEq | BinOp::StrictNe), a, c) => match (def.get(a), def.get(c)) {
                    (Some(Op::Const(Const::Str(x))), Some(Op::Const(Const::Str(y)))) => Some(Const::Bool((x == y) == (*op == BinOp::StrictEq))),
                    _ => None,
                },
                _ => None,
            };
            if let Some(k) = new
                && matches!(i.exc, Exc::None)
            {
                i.op = Op::Const(k.clone());
                def.insert(i.dst, Op::Const(k));
            }
        }
        if let Term::Branch(c, t, ta, e, ea) = &b.term
            && let Some(Op::Const(Const::Bool(v))) = def.get(c)
        {
            b.term = if *v { Term::Jump(*t, ta.clone()) } else { Term::Jump(*e, ea.clone()) };
        }
    }
}

/// `const { a, b } = f()` with `f` inlined, returning an object it makes: the test that the value is not null or undefined goes
/// (scalar replacement then sees only the property reads).
pub(super) fn coercible(f: &mut Func) {
    use rustc_hash::FxHashSet;
    let is = |op: &Op| matches!(op, Op::Prim(super::super::hir::Prim::RequireObjectCoercible, _));
    if !f.blocks.iter().flat_map(|b| &b.insts).any(|i| is(&i.op)) {
        return;
    }
    // objects made here, and the block parameters that get only such
    let mut obj: FxHashSet<ValId> = f.blocks.iter().flat_map(|b| &b.insts).filter(|i| matches!(i.op, Op::NewObj(..) | Op::NewArr(_) | Op::MakeClosure(..) | Op::FuncObj(_) | Op::RegExpLit(..))).map(|i| i.dst).collect();
    let mut entered: FxHashSet<ValId> = FxHashSet::default();
    let mut params: FxHashSet<ValId> = f.blocks.iter().flat_map(|b| b.params.iter().copied()).collect();
    loop {
        let n = params.len();
        for b in &f.blocks {
            for (t, args) in mir::edges(b) {
                for (p, a) in f.blocks[t as usize].params.iter().zip(args) {
                    entered.insert(*p);
                    if !obj.contains(a) && !params.contains(a) {
                        params.remove(p);
                    }
                }
            }
        }
        if params.len() == n {
            break;
        }
    }
    obj.extend(params.into_iter().filter(|p| entered.contains(p)));
    let mut repl: FxHashMap<ValId, ValId> = FxHashMap::default();
    for b in &mut f.blocks {
        b.insts.retain(|i| match &i.op {
            Op::Prim(_, xs) if is(&i.op) && obj.contains(&xs[0]) => {
                repl.insert(i.dst, xs[0]);
                false
            }
            _ => true,
        });
    }
    super::replace_uses(f, &repl);
}

/// Function objects (and constants) nothing uses any more: a callback whose every call was inlined. Left in place, the
/// closure would keep its function in the program with the captured cells as its environment, so the predictions would
/// still see that body's reads and writes of the caller's objects (making them escape or go generic).
pub(super) fn remove_dead_values(f: &mut Func) {
    loop {
        let mut used = rustc_hash::FxHashSet::default();
        for b in &f.blocks {
            for i in &b.insts {
                used.extend(predict::operands(&i.op));
            }
            match &b.term {
                Term::Branch(c, ..) => {
                    used.insert(*c);
                }
                Term::Return(v) | Term::Throw(v, _, _) | Term::Yield { val: v, .. } | Term::Await { val: v, .. } => {
                    used.insert(*v);
                }
                Term::Jump(..) | Term::Unreachable => {}
            }
            for (_, a) in mir::edges(b) {
                used.extend(a.iter().copied());
            }
        }
        let mut removed = false;
        for b in &mut f.blocks {
            b.insts.retain(|i| {
                let dead = matches!(i.op, Op::MakeClosure(..) | Op::FuncObj(_) | Op::Const(_)) && matches!(i.exc, Exc::None) && !used.contains(&i.dst);
                removed |= dead;
                !dead
            });
        }
        if !removed {
            return;
        }
    }
}


/// A cell no closure captures any more whose one store follows its creation in the same block, with nothing in between
/// that can leave the block: every load runs after that store (loads are dominated by the cell's creation), so each load
/// is the stored value. That is a `const` captured by a callback whose calls were all inlined.
pub(super) fn single_store_cells(f: &mut Func) {
    use rustc_hash::FxHashSet;
    let mut cells: FxHashSet<ValId> = FxHashSet::default();
    for b in &f.blocks {
        for i in &b.insts {
            if matches!(i.op, Op::NewCell(_)) {
                cells.insert(i.dst);
            }
        }
    }
    if cells.is_empty() {
        return;
    }
    // disqualify cells used other than as the cell of a load / store; count stores
    let mut stores: FxHashMap<ValId, u32> = FxHashMap::default();
    let mut bad: FxHashSet<ValId> = FxHashSet::default();
    for b in &f.blocks {
        for i in &b.insts {
            match &i.op {
                Op::LoadCell(_) => {}
                Op::StoreCell(c, x) => {
                    *stores.entry(*c).or_default() += 1;
                    bad.insert(*x);
                }
                op => bad.extend(predict::operands(op)),
            }
            if let Exc::To(_, a) = &i.exc {
                bad.extend(a.iter().copied());
            }
        }
        for (_, a) in mir::edges(b) {
            bad.extend(a.iter().copied());
        }
        match &b.term {
            Term::Branch(c, ..) => {
                bad.insert(*c);
            }
            Term::Return(v) | Term::Throw(v, _, _) | Term::Yield { val: v, .. } | Term::Await { val: v, .. } => {
                bad.insert(*v);
            }
            _ => {}
        }
    }
    // the store right after the creation (same block, nothing with an exception edge between)
    let mut value: FxHashMap<ValId, ValId> = FxHashMap::default();
    for b in &f.blocks {
        let mut open: Option<ValId> = None;
        for i in &b.insts {
            match &i.op {
                Op::NewCell(_) if cells.contains(&i.dst) && !bad.contains(&i.dst) && stores.get(&i.dst) == Some(&1) => open = Some(i.dst),
                Op::StoreCell(c, x) if open == Some(*c) => {
                    value.insert(*c, *x);
                    open = None;
                }
                _ if !matches!(i.exc, Exc::None) => open = None,
                _ => {}
            }
        }
    }
    if value.is_empty() {
        return;
    }
    let mut repl: FxHashMap<ValId, ValId> = FxHashMap::default();
    for b in &mut f.blocks {
        // the creation and the store stay (cheap; the store's own value may be used): only the loads go
        b.insts.retain(|i| match &i.op {
            Op::LoadCell(c) if value.contains_key(c) => {
                repl.insert(i.dst, value[c]);
                false
            }
            _ => true,
        });
    }
    super::replace_uses(f, &repl);
}

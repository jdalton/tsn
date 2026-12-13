//! Operations that cannot throw once specialized (decision §8.1, exception checks).
//!
//! MIR gives every operation with JS semantics that may throw an exception edge (`a < b` may call valueOf, mix a BigInt…).
//! After specialization most of them are plain machine operations on unboxed numbers, which cannot throw: the
//! pending-exception check after them (a global load and a branch) is dead weight, and it also kept the throws summary
//! from proving small numeric functions (fib) non-throwing, so their callers checked after every call.
//!
//! Two views of the same fact:
//! - `lir_pure`: a LIR operation that never sets the pending flag (whitelist; everything else is assumed to throw).
//! - `mir_pure`: a MIR instruction whose expansion, under the function's predictions, is made only of such operations.
//!   Conservative: numeric / boolean operators whose operands and result are all in unboxed representations, and a few
//!   operations that never throw on any value. Used by the throws summary (mir_exc.rs `nothrow_funcs`), before LIR
//!   exists. LIR checks the claim: an exception edge marked inside a function of the summary is an internal error
//!   (lir_exc.rs `mark_exc`), so a wrong claim stops the build instead of losing an exception.
use super::hir::{BinOp, UnOp};
use super::lir::LOp;
use super::lir_opt::OOp;
use super::mir::{self, Op};
use super::predict::{FuncPred, Rep};

/// A LIR operation that never leaves an exception pending.
pub fn lir_pure(op: &LOp) -> bool {
    match op {
        LOp::ConstF64(_)
        | LOp::ConstBool(_)
        | LOp::ConstUndef
        | LOp::ConstNull
        | LOp::ConstStr(_)
        | LOp::Param(_)
        | LOp::BoxF64(_)
        | LOp::BoxBool(_)
        | LOp::BoolToF64(_)
        | LOp::TruthyF64(_)
        | LOp::F64Bin(..)
        | LOp::F64Cmp(..)
        | LOp::F64Neg(_)
        | LOp::F64BitNot(_)
        | LOp::BoolNot(_)
        | LOp::BoolEq(..)
        | LOp::EnvCell(_)
        | LOp::EnvVal(_)
        | LOp::This => true,
        LOp::Opt(o) => match o {
            OOp::Unbox(..) | OOp::Conv(..) | OOp::IntBin(..) | OOp::BitBin(..) | OOp::IntNeg(_) | OOp::IntCmp(..) | OOp::LocalGet(_) => true,
            OOp::ToI32(t, _) => *t != super::lir::LTy::V,
            _ => false,
        },
        _ => false,
    }
}

fn numeric(r: Rep) -> bool {
    matches!(r, Rep::F64 | Rep::I32 | Rep::I64)
}
fn int(r: Rep) -> bool {
    matches!(r, Rep::I32 | Rep::I64)
}

/// A MIR instruction that cannot throw under these predictions (see the module comment): exactly the operand
/// representations for which lir_opt.rs (`bin`, the `Unary` arms) picks an unboxed expansion, with every operand a proven
/// number (so no ToNumber of an unknown value happens inside).
pub fn mir_pure(p: Option<&FuncPred>, i: &mir::Inst) -> bool {
    let Some(p) = p else { return false };
    if p.insts.contains_key(&i.dst) {
        return false; // a specialized expansion of its own (guards, calls…): not claimed here
    }
    let r = |v: mir::ValId| p.reps.get(v as usize).copied().unwrap_or(Rep::V);
    use BinOp::*;
    match &i.op {
        Op::Bin(op, a, b) => {
            let (ra, rb, rd) = (r(*a), r(*b), r(i.dst));
            let nums = numeric(ra) && numeric(rb);
            match op {
                Lt | Le | Gt | Ge | StrictEq | StrictNe | LooseEq | LooseNe if nums => true,
                StrictEq | StrictNe | LooseEq | LooseNe => ra == Rep::Bool && rb == Rep::Bool,
                Add | Sub | Mul | Div | Mod | Exp => nums,
                BitAnd | BitOr | BitXor | Shl | Shr | UShr => nums && int(rd),
                InstanceOf | In | Lt | Le | Gt | Ge => false,
            }
        }
        Op::Unary(op, a) => {
            let (ra, rd) = (r(*a), r(i.dst));
            match op {
                UnOp::Neg | UnOp::BitNot => numeric(ra) && int(rd),
                UnOp::Inc | UnOp::Dec => numeric(ra) && numeric(rd),
                UnOp::Plus | UnOp::ToNumeric => numeric(ra),
                UnOp::Not | UnOp::Typeof => false,
            }
        }
        _ => false,
    }
}

/// The throws summary's view: pure under the function's predictions and under those of each of its hinted clones (a
/// direct call of the function may run a clone).
pub fn mir_pure_prog(p: &super::predict::Predictions, f: &mir::Func, i: &mir::Inst) -> bool {
    mir_pure(p.funcs.get(&f.id), i) && p.clones.iter().filter(|c| c.orig == f.id).all(|c| mir_pure(Some(&c.pred), i))
}

/// `mark_exc`: the MIR instruction just expanded (from instruction `start` of the current block on) needs no
/// pending-exception check because every LIR operation of its expansion is pure. In a function the throws summary
/// proved non-throwing, a check that is still needed means `mir_pure` claimed too much: an internal error.
pub(super) fn skip_check(s: &super::lir::Sp, start: usize) -> bool {
    let insts = &s.out.blocks[s.cur].insts;
    if insts.len() <= start || insts[start..].iter().all(|i| lir_pure(&i.op)) {
        return true;
    }
    if s.nothrow.contains(&s.out.id) {
        panic!("v2 internal error: {} is in the throws summary but has an operation that may throw: {:?}", s.out.name, insts.get(start..).map(|v| v.iter().map(|i| &i.op).collect::<Vec<_>>()));
    }
    false
}

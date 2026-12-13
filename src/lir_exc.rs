//! LIR for exceptions, generators and async functions (decision §8.1): exception edges become pending-flag checks
//! after the operation; direct calls of functions the throws summary proved not to throw get no check.
use super::*;

/// Where control goes when the pending-exception flag is found set after an instruction.
#[derive(Clone, Debug)]
pub enum LExc {
    None,
    /// leave the function (the exception stays pending)
    Ret,
    /// to a handler block with these arguments for its parameters
    To(u32, Vec<LVal>),
}

impl Sp<'_> {
    pub(super) fn lexc(&mut self, e: &mir::Exc) -> LExc {
        match e {
            mir::Exc::None => LExc::None,
            mir::Exc::Ret => LExc::Ret,
            mir::Exc::To(h, args) => LExc::To(*h, args.iter().enumerate().map(|(i, &a)| self.as_param(a, *h, i)).collect()),
        }
    }

    /// Give the last LIR instruction of a MIR instruction's expansion its exception edge (the check follows the whole
    /// expansion: a conversion inside it that throws only leaves garbage in values the handler never reads).
    pub(super) fn mark_exc(&mut self, i: &mir::Inst, exc: LExc, start: usize) {
        if matches!(exc, LExc::None) {
            return;
        }
        if let Op::CallDirect(d, _) = &i.op
            && self.nothrow.contains(d)
        {
            return;
        }
        if crate::lir_opt::nothrow_call(self, i) {
            return; // proven by the predictions' throws summary (predict.rs pred_nothrow)
        }
        if self.out.blocks[self.cur].insts[start..].iter().all(|x| crate::lir_opt::cannot_throw(&x.op)) {
            return; // the whole expansion cannot throw (unboxed / proven operations, lir_opt.rs)
        }
        if super::super::lir_pure::skip_check(self, start) {
            return;
        }
        let insts = &mut self.out.blocks[self.cur].insts;
        if insts.len() > start {
            let last = insts.last_mut().unwrap();
            last.exc = exc;
            last.src = i.src;
        }
    }

    pub(super) fn exc_op(&mut self, op: &Op) -> LOp {
        match op {
            Op::CatchValue => LOp::CatchValue,
            Op::ResumeKind => LOp::ResumeKind,
            Op::ResumeVal => LOp::ResumeVal,
            Op::DelegateIter(v) => LOp::DelegateIter(self.to(*v, LTy::V)),
            Op::DelegateStep(it, k, v) => LOp::DelegateStep(self.to(*it, LTy::V), self.to(*k, LTy::F64), self.to(*v, LTy::V)),
            _ => unreachable!("not an exception / generator operation: {op:?}"),
        }
    }
}

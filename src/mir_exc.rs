//! MIR for exceptions, generators and async functions (docs/design-v2-ir.md §3.1, decision §8.1).
//!
//! Exception edges: every instruction that may throw carries `Inst.exc`: `Exc::Ret` (out of the function) or
//! `Exc::To(handler, args)`. Inside a try region the builder ends the block right after such an instruction, so the
//! handler's block parameters receive the variables' values as they were before the instruction (the edge's args).
//!
//! try / catch / finally: the try body's handler is the catch block (or, without catch, the finally's exception entry);
//! the catch body's handler is the finally's exception entry. A finally block is entered by every completion that
//! leaves the protected region — normal, throw, return, break / continue out of it — with a completion record held in
//! two builder-internal variables (kind, value): kind 0 normal, 1 throw, 2 return, 3+i the i-th break / continue target
//! crossing it. After the finally body the record is dispatched (ECMA-262 14.15.3: a completion of the finally body
//! itself — its own return / break / throw — replaces the record, which happens naturally because those statements are
//! lowered after the finally is popped).
//!
//! Generators / async functions: `yield` and `await` are terminators (`Term::Yield` / `Term::Await`) whose resume
//! block reads `ResumeKind` (0 next / fulfilled, 1 throw / rejected, 2 return) and `ResumeVal`; MIR stays an ordinary
//! CFG, the LIR splits the function into a state machine.
use super::*;
use std::collections::BTreeMap;

/// A break / continue target: (loop index, is break) or (label index, is continue)
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Exit {
    Loop(usize, bool),
    Label(usize, bool),
}

/// A finally block being built: where completions go and the completion-record variables.
pub struct Fin {
    block: BlockId,
    kind: DeclId,
    val: DeclId,
    /// loops enclosing the try statement (break / continue to loops[i] with i < loops crosses this finally)
    loops: usize,
    /// labels in scope at the try statement (a labeled jump to labels[i] with i < labels crosses this finally)
    labels: usize,
    /// break / continue targets crossing it: record kind 3 + position
    exits: Vec<Exit>,
    normal: bool,
    ret: bool,
}

/// A source location an instruction names (uncaught-error header, "x is not a function" text).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Loc {
    pub off: u32,
    pub url: String,
    pub line: u32,
    pub col: u32,
    /// the line as Node shows it (TypeScript syntax blanked)
    pub text: hir::LineText,
    /// the callee expression as V8 prints it, for calls / `new` at this location ("" if none)
    pub callee: String,
    /// a location MIR inlining brought in (src/inline.rs): the JS frames it stands for, innermost first — the inlined
    /// function at this line:col, then each call site out to the function the code is in (empty: not inlined)
    pub inl: Vec<InlFrame>,
}

/// One JS frame of an inlined location (Error.stack: rt/tsn2_stack.h TSN2_POSI / TSN2_FNSYMI).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct InlFrame {
    pub id: u64,
    pub name: String,
    /// TsnFnSym2 kind: 0 plain, 1 constructor, 2 module body
    pub kind: u8,
    pub url: String,
    pub line: u32,
    pub col: u32,
}

/// The TsnFnSym2 kind of a function (rt/tsn2_stack.h).
pub fn sym_kind(k: &hir::FnKind) -> u8 {
    match k {
        hir::FnKind::Init => 2,
        hir::FnKind::ClassBase | hir::FnKind::ClassDerived | hir::FnKind::ClassDerivedDefault => 1,
        _ => 0,
    }
}

/// Module facts the builder needs for locations.
pub struct Ctx {
    url: String,
    locs: BTreeMap<u32, (u32, u32, hir::LineText)>,
    callees: BTreeMap<u32, String>,
    /// a JS built-in written in TypeScript (nodelib::BOOTSTRAP): its code names no location (an error raised in it reports
    /// the caller's, as for a built-in in C)
    builtin: bool,
}

impl Ctx {
    pub fn new(m: &hir::Module) -> Ctx {
        let builtin = crate::nodelib::BOOTSTRAP.iter().any(|b| m.url == format!("tsn:/lib/{b}.ts"));
        Ctx { url: m.url.clone(), locs: m.locs.clone(), callees: m.callees.clone(), builtin }
    }
    /// The locations a function's instructions and throws name, by offset (none in a built-in: its offsets are cleared).
    pub fn used(&self, f: &mut Func) -> Vec<Loc> {
        if self.builtin {
            for b in f.blocks.iter_mut() {
                b.insts.iter_mut().for_each(|i| i.src = u32::MAX);
                if let Term::Throw(_, _, o) = &mut b.term {
                    *o = u32::MAX;
                }
            }
            return Vec::new();
        }
        let mut offs: Vec<u32> = Vec::new();
        for b in &f.blocks {
            for i in &b.insts {
                if i.src != u32::MAX {
                    offs.push(i.src);
                }
            }
            if let Term::Throw(_, _, o) = &b.term
                && *o != u32::MAX
            {
                offs.push(*o);
            }
        }
        offs.sort();
        offs.dedup();
        offs.into_iter()
            .filter_map(|o| {
                let (line, col, text) = self.locs.get(&o)?.clone();
                Some(Loc { off: o, url: self.url.clone(), line, col, text, callee: self.callees.get(&o).cloned().unwrap_or_default(), inl: Vec::new() })
            })
            .collect()
    }
}

/// Types of the operations defined here (op_ty's fallback).
/// Top-level await is supported in the entry module only (the last init): an imported module's body would have to be
/// awaited by its importers (async module evaluation, ECMA-262 16.2.1.5.3), which module order does not do yet.
pub fn check_tla(mods: &[hir::Module], inits: &[DeclId]) -> Res<()> {
    let entry = inits.last();
    for m in mods {
        if m.init_async && entry != Some(&hir::init_id(&m.path)) {
            return Err(format!("v2: top-level await in an imported module ({}) not supported yet", m.path));
        }
    }
    Ok(())
}

pub fn op_ty(op: &Op) -> MTy {
    match op {
        Op::ResumeKind => MTy::F64,
        _ => MTy::V,
    }
}

/// Whether an operation may throw (by its semantics: ToPrimitive of a value may run user code; property access on
/// null / undefined; calls). Operand types are MIR's (V = any value).
pub fn may_throw(op: &Op, tys: &[MTy]) -> bool {
    let v = |x: &ValId| tys[*x as usize] == MTy::V;
    match op {
        Op::Const(_)
        | Op::Param(_)
        | Op::Truthy(_)
        | Op::IsNullish(_)
        | Op::LoadModVar(_)
        | Op::StoreModVar(..)
        | Op::NewObj(..)
        | Op::NewCell(_)
        | Op::LoadCell(_)
        | Op::StoreCell(..)
        | Op::EnvCell(_)
        | Op::EnvVal(_)
        | Op::MakeClosure(..)
        | Op::FuncObj(_)
        | Op::NewArr(_)
        | Op::This
        | Op::CatchValue
        | Op::NewTarget
        | Op::ResumeKind
        | Op::ResumeVal
        | Op::Builtin(..)
        | Op::Prim(super::hir::Prim::ArgAt | super::hir::Prim::ArgsFrom | super::hir::Prim::ArgsLen | super::hir::Prim::MakeArguments, _) => false,
        Op::Unary(UnOp::Not | UnOp::Typeof, _) => false,
        Op::TypeChk(_, c) => c.mode.throws(),
        Op::Unary(_, x) | Op::ToNum(x) | Op::ToStr(x) => v(x),
        Op::Bin(BinOp::StrictEq | BinOp::StrictNe, ..) => false,
        Op::Bin(BinOp::InstanceOf | BinOp::In, ..) => true,
        Op::Bin(_, a, b) => v(a) || v(b),
        _ => true,
    }
}

static NO_ARGS: Vec<ValId> = Vec::new();

/// The control-flow edges leaving a block with their arguments: the terminator's, then the exception edges of its
/// instructions.
pub fn edges(b: &Block) -> Vec<(BlockId, &Vec<ValId>)> {
    let mut out: Vec<(BlockId, &Vec<ValId>)> = match &b.term {
        Term::Jump(t, a) => vec![(*t, a)],
        Term::Branch(_, t, ta, f, fa) => vec![(*t, ta), (*f, fa)],
        Term::Throw(_, Exc::To(h, a), _) => vec![(*h, a)],
        Term::Yield { resume, .. } | Term::Await { resume, .. } => vec![(*resume, &NO_ARGS)],
        _ => vec![],
    };
    for i in &b.insts {
        if let Exc::To(h, a) = &i.exc {
            out.push((*h, a));
        }
    }
    out
}

/// Add a block argument for `target` on an exception edge of `b` (SSA construction); false if `b` reaches `target`
/// by its terminator's normal edge instead.
pub fn push_exc_arg(b: &mut Block, target: BlockId, val: ValId) -> bool {
    if let Term::Throw(_, Exc::To(h, a), _) = &mut b.term
        && *h == target
    {
        a.push(val);
        return true;
    }
    for i in b.insts.iter_mut().rev() {
        if let Exc::To(h, a) = &mut i.exc
            && *h == target
        {
            a.push(val);
            return true;
        }
    }
    false
}

/// Module-level functions that can never throw (the throws summary, decision §8.1): no throw, no instruction with an
/// exception edge except direct calls of functions that cannot throw (fixpoint over the call graph). Plain functions
/// only: generators and async functions report errors through their result objects anyway.
/// `pure`: an instruction with an exception edge that cannot throw after all (src/lir_pure.rs, from the predictions).
pub fn nothrow_funcs(funcs: &[Func], pure: &(dyn Fn(&Func, &Inst) -> bool + Sync)) -> rustc_hash::FxHashSet<DeclId> {
    let mut cand: rustc_hash::FxHashSet<DeclId> = funcs.iter().filter(|f| f.gk == hir::GenKind::None && !f.is_init).map(|f| f.id).collect();
    loop {
        let before = cand.len();
        for f in funcs {
            if !cand.contains(&f.id) {
                continue;
            }
            let bad = f.blocks.iter().any(|b| {
                matches!(b.term, Term::Throw(..))
                    || b.insts.iter().any(|i| match (&i.exc, &i.op) {
                        (Exc::None, _) => false,
                        (_, Op::CallDirect(d, _)) => !cand.contains(d),
                        _ => !pure(f, i),
                    })
            });
            if bad {
                cand.remove(&f.id);
            }
        }
        if cand.len() == before {
            return cand;
        }
    }
}

impl Builder {
    fn tmp_var(&mut self) -> DeclId {
        self.ntmp += 1;
        DeclId(0xffff_ffff_0000_0000 | self.ntmp)
    }
    fn cur_exc(&self) -> Exc {
        match self.handlers.last() {
            Some(&h) => Exc::To(h, Vec::new()),
            None => Exc::Ret,
        }
    }

    /// `throw v` at source offset `off` (u32::MAX: rethrow, the exception keeps its location).
    pub(super) fn do_throw(&mut self, v: ValId, off: u32) {
        if self.done {
            return;
        }
        let e = self.cur_exc();
        self.terminate(Term::Throw(v, e, off));
    }

    /// A `return` statement: async generators await the operand first (14.10.1).
    pub(super) fn stmt_return(&mut self, v: ValId) {
        let v = if self.f.gk == hir::GenKind::AsyncGen && !self.done { self.suspend(v, false) } else { v };
        self.do_return(v);
    }

    /// `return v`: through the enclosing finally blocks.
    pub(super) fn do_return(&mut self, v: ValId) {
        if self.done {
            return;
        }
        if let Some(f) = self.fins.last_mut() {
            f.ret = true;
            let (k, val, blk) = (f.kind, f.val, f.block);
            let c = self.konst(Const::Num(2.0));
            self.write(k, c);
            self.write(val, v);
            self.jump(blk);
        } else {
            self.terminate(Term::Return(v));
        }
    }

    /// `break` / `continue` of loop `li`: through the finally blocks between here and the loop.
    pub(super) fn do_loop_jump(&mut self, li: usize, brk: bool) {
        self.do_exit(Exit::Loop(li, brk));
    }

    /// A break / continue: through the innermost finally it crosses (record kind 3 + exit position), else directly.
    pub(super) fn do_exit(&mut self, e: Exit) {
        if self.done {
            return;
        }
        if let Some(f) = self.fins.last_mut()
            && match e {
                Exit::Loop(li, _) => li < f.loops,
                Exit::Label(i, _) => i < f.labels,
            }
        {
            let i = match f.exits.iter().position(|&x| x == e) {
                Some(i) => i,
                None => {
                    f.exits.push(e);
                    f.exits.len() - 1
                }
            };
            let (k, val, blk) = (f.kind, f.val, f.block);
            let c = self.konst(Const::Num(3.0 + i as f64));
            let u = self.konst(Const::Undef);
            self.write(k, c);
            self.write(val, u);
            self.jump(blk);
        } else {
            let t = match e {
                Exit::Loop(li, brk) => {
                    let (b, c) = self.loops[li];
                    if brk { b } else { c }
                }
                Exit::Label(i, cont) => {
                    let l = &self.labels[i];
                    if cont { l.2.unwrap() } else { l.1 }
                }
            };
            self.jump(t);
        }
    }

    /// Normal completion of a try / catch body: to the finally (record kind 0) or past the statement.
    fn complete_normal(&mut self, has_fin: bool, after: BlockId) {
        if self.done {
            return;
        }
        if has_fin {
            let f = self.fins.last_mut().unwrap();
            f.normal = true;
            let (k, val, blk) = (f.kind, f.val, f.block);
            let c = self.konst(Const::Num(0.0));
            let u = self.konst(Const::Undef);
            self.write(k, c);
            self.write(val, u);
            self.jump(blk);
        } else {
            self.jump(after);
        }
    }

    pub(super) fn exc_stmt(&mut self, s: &HStmt) -> Res<()> {
        match s {
            HStmt::Throw(e, off) => {
                let v = self.expr(e)?;
                self.do_throw(v, *off);
            }
            HStmt::Try { body, catch, finally } => self.try_stmt(body, catch.as_ref(), finally.as_deref())?,
            _ => unreachable!(),
        }
        Ok(())
    }

    fn try_stmt(&mut self, body: &[HStmt], catch: Option<&(Option<Var>, Vec<HStmt>)>, finally: Option<&[HStmt]>) -> Res<()> {
        let after = self.new_block();
        let has_fin = finally.is_some();
        let fexc = if has_fin {
            let (kind, val, block) = (self.tmp_var(), self.tmp_var(), self.new_block());
            self.fins.push(Fin { block, kind, val, loops: self.loops.len(), labels: self.labels.len(), exits: Vec::new(), normal: false, ret: false });
            Some(self.new_block())
        } else {
            None
        };
        let hc = catch.map(|_| self.new_block());
        // the protected body
        let h = hc.or(fexc).unwrap();
        self.handlers.push(h);
        self.stmts(body)?;
        self.handlers.pop();
        self.complete_normal(has_fin, after);
        // catch (its own exceptions go to the finally)
        if let (Some(h), Some((v, hb))) = (hc, catch) {
            self.seal(h);
            self.switch_to(h);
            if self.preds[h as usize].is_empty() {
                self.done = true;
            }
            if let Some(fx) = fexc {
                self.handlers.push(fx);
            }
            let e = self.emit(Op::CatchValue, HTy::Other);
            if let Some(v) = v {
                self.assign(*v, e);
            }
            self.stmts(hb)?;
            if fexc.is_some() {
                self.handlers.pop();
            }
            self.complete_normal(has_fin, after);
        }
        if let (Some(fx), Some(fbody)) = (fexc, finally) {
            let f = self.fins.pop().unwrap();
            // exception entry: record kind 1 with the exception
            self.seal(fx);
            self.switch_to(fx);
            let threw = !self.preds[fx as usize].is_empty();
            if threw {
                let e = self.emit(Op::CatchValue, HTy::Other);
                let c = self.konst(Const::Num(1.0));
                self.write(f.kind, c);
                self.write(f.val, e);
                self.jump(f.block);
            } else {
                self.done = true;
            }
            self.seal(f.block);
            self.switch_to(f.block);
            if self.preds[f.block as usize].is_empty() {
                self.done = true;
            }
            self.stmts(fbody)?;
            if !self.done {
                let k = self.read(f.kind);
                let val = self.read(f.val);
                let mut cases: Vec<(f64, usize)> = Vec::new();
                if f.normal {
                    cases.push((0.0, usize::MAX));
                }
                if threw {
                    cases.push((1.0, usize::MAX - 1));
                }
                if f.ret {
                    cases.push((2.0, usize::MAX - 2));
                }
                for i in 0..f.exits.len() {
                    cases.push((3.0 + i as f64, i));
                }
                let n = cases.len();
                for (ci, (code, what)) in cases.into_iter().enumerate() {
                    // the last case needs no test
                    let (yes, no) = if ci + 1 < n {
                        let c = self.konst(Const::Num(code));
                        let t = self.emit(Op::Bin(BinOp::StrictEq, k, c), HTy::Bool);
                        let (yes, no) = (self.new_block(), self.new_block());
                        self.terminate(Term::Branch(t, yes, vec![], no, vec![]));
                        self.seal(yes);
                        self.seal(no);
                        self.switch_to(yes);
                        (yes, Some(no))
                    } else {
                        (self.cur, None)
                    };
                    let _ = yes;
                    match what {
                        usize::MAX => self.jump(after),
                        x if x == usize::MAX - 1 => self.do_throw(val, u32::MAX),
                        x if x == usize::MAX - 2 => self.do_return(val),
                        i => {
                            self.do_exit(f.exits[i]);
                        }
                    }
                    if let Some(no) = no {
                        self.switch_to(no);
                    }
                }
                if n == 0 {
                    self.terminate(Term::Unreachable);
                }
            }
        }
        self.seal(after);
        self.switch_to(after);
        if self.preds[after as usize].is_empty() {
            self.done = true;
        }
        Ok(())
    }

    pub(super) fn exc_expr(&mut self, e: &HExpr) -> Res<ValId> {
        let _h = e.ty;
        Ok(match &e.k {
            EK::Loc(off, x) => {
                let save = self.src;
                self.src = *off;
                let v = self.expr(x);
                self.src = save;
                v?
            }
            EK::Await(x) => {
                let v = self.expr(x)?;
                self.suspend(v, false)
            }
            EK::Yield(x, false) => {
                let v = match x {
                    Some(x) => self.expr(x)?,
                    None => self.konst(Const::Undef),
                };
                if self.f.gk == hir::GenKind::AsyncGen {
                    // AsyncGeneratorYield awaits the operand first
                    let a = self.suspend(v, false);
                    self.suspend(a, true)
                } else {
                    self.suspend(v, true)
                }
            }
            EK::Yield(x, true) => {
                let x = x.as_ref().ok_or("yield* without an operand")?;
                let v = self.expr(x)?;
                self.yield_star(v)?
            }
            _ => unreachable!(),
        })
    }

    /// Suspend at a yield (generator) or an await; the value it resumes with. A resumption by `throw` throws here, by
    /// `return` (generators) returns from here (through the finally blocks).
    fn suspend(&mut self, v: ValId, is_yield: bool) -> ValId {
        if self.done {
            return self.konst(Const::Undef);
        }
        let resume = self.new_block();
        self.terminate(if is_yield { Term::Yield { val: v, resume } } else { Term::Await { val: v, resume } });
        self.seal(resume);
        self.switch_to(resume);
        let k = self.emit(Op::ResumeKind, HTy::Num);
        let rv = self.emit(Op::ResumeVal, HTy::Other);
        let cont = self.new_block();
        // throw
        let one = self.konst(Const::Num(1.0));
        let t = self.emit(Op::Bin(BinOp::StrictEq, k, one), HTy::Bool);
        let (bt, bn) = (self.new_block(), self.new_block());
        self.terminate(Term::Branch(t, bt, vec![], bn, vec![]));
        self.seal(bt);
        self.seal(bn);
        self.switch_to(bt);
        self.do_throw(rv, u32::MAX);
        self.switch_to(bn);
        if is_yield {
            // return
            let two = self.konst(Const::Num(2.0));
            let t = self.emit(Op::Bin(BinOp::StrictEq, k, two), HTy::Bool);
            let (br, bc) = (self.new_block(), self.new_block());
            self.terminate(Term::Branch(t, br, vec![], bc, vec![]));
            self.seal(br);
            self.seal(bc);
            self.switch_to(br);
            if self.f.gk == hir::GenKind::AsyncGen {
                // AsyncGeneratorYield: a return resumption awaits the value, then returns it
                let a = self.suspend(rv, false);
                self.do_return(a);
            } else {
                self.do_return(rv);
            }
            self.switch_to(bc);
        }
        self.jump(cont);
        self.seal(cont);
        self.switch_to(cont);
        rv
    }

    /// `yield* it` (ECMA-262 15.5.5, sync generators; async generators await each inner result): a loop over the inner
    /// iterator's steps, forwarding next / throw / return.
    fn yield_star(&mut self, v: ValId) -> Res<ValId> {
        let it = self.emit(Op::DelegateIter(v), HTy::Other);
        let (kv, rvv) = (self.tmp_var(), self.tmp_var());
        let z = self.konst(Const::Num(0.0));
        let u = self.konst(Const::Undef);
        self.write(kv, z);
        self.write(rvv, u);
        let (head, exit) = (self.new_block(), self.new_block());
        self.jump(head);
        self.switch_to(head);
        let k = self.read(kv);
        let rv = self.read(rvv);
        // DelegateStep: the inner result object (after awaiting it in async generators), or for a missing
        // throw / return method the spec's fallback (closes the iterator and throws a TypeError / completes the return)
        let mut r = self.emit(Op::DelegateStep(it, k, rv), HTy::Other);
        if self.f.gk == hir::GenKind::AsyncGen {
            r = self.suspend(r, false);
        }
        let done = self.emit(Op::GetProp(r, "done".into()), HTy::Other);
        let dt = self.emit(Op::Truthy(done), HTy::Bool);
        let (bd, bn) = (self.new_block(), self.new_block());
        self.terminate(Term::Branch(dt, bd, vec![], bn, vec![]));
        self.seal(bd);
        self.seal(bn);
        // done: the value is the result of yield* (or, for a return resumption, the generator returns it)
        self.switch_to(bd);
        let val = self.emit(Op::GetProp(r, "value".into()), HTy::Other);
        let two = self.konst(Const::Num(2.0));
        let isret = self.emit(Op::Bin(BinOp::StrictEq, k, two), HTy::Bool);
        let (br, bv) = (self.new_block(), self.new_block());
        self.terminate(Term::Branch(isret, br, vec![], bv, vec![]));
        self.seal(br);
        self.seal(bv);
        self.switch_to(br);
        self.do_return(val);
        self.switch_to(bv);
        let res = self.new_val(MTy::V);
        self.f.blocks[exit as usize].params.push(res);
        self.terminate(Term::Jump(exit, vec![val]));
        // not done: yield the inner value; the resumption decides the next step
        self.switch_to(bn);
        let yv = self.emit(Op::GetProp(r, "value".into()), HTy::Other);
        let resume = self.new_block();
        self.terminate(Term::Yield { val: yv, resume });
        self.seal(resume);
        self.switch_to(resume);
        let nk = self.emit(Op::ResumeKind, HTy::Num);
        let nv = self.emit(Op::ResumeVal, HTy::Other);
        self.write(kv, nk);
        self.write(rvv, nv);
        self.jump(head);
        self.seal(head);
        self.seal(exit);
        self.switch_to(exit);
        Ok(res)
    }
}

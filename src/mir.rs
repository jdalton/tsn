//! MIR: what the JS semantics are (docs/design-v2-ir.md §3). SSA over a CFG with block parameters, explicit evaluation order,
//! uniform representation (V / F64 / Bool). One operation per JS semantic; predictions never change MIR.
//! Built per function from HIR (SSA construction: Braun et al. 2013, "Simple and Efficient Construction of SSA Form").
use super::hir::{self, BinOp, Builtin, DeclId, EK, HExpr, HStmt, HTy, Key, Place, UnOp, Var};
use rustc_hash::{FxHashMap, FxHashSet};
use std::fmt::Write;

#[path = "mir_exc.rs"]
mod exc;
pub use exc::{InlFrame, Loc, check_tla, edges, nothrow_funcs, sym_kind};
#[path = "mir_class.rs"]
mod class;
#[path = "mir_flow.rs"]
mod flow;
pub use class::ClassOp;

pub type ValId = u32;
pub type BlockId = u32;

/// MIR value types: only what the operation itself guarantees (semantics), never what the checker claims.
#[derive(Clone, Copy, PartialEq, Eq, Debug, Hash)]
pub enum MTy {
    V,
    F64,
    Bool,
    /// a variable cell shared with closures (not a JS value)
    Cell,
}

#[derive(Clone, Debug, PartialEq)]
pub enum Const {
    Num(f64),
    /// decimal digits (with a leading - for negative values)
    BigInt(String),
    Str(String),
    Bool(bool),
    Undef,
    Null,
}

#[derive(Clone, Debug)]
pub enum Op {
    Const(Const),
    Param(u32),
    /// a type fact's check point (src/types.rs): the value, a TypeError when its type says otherwise (debug builds do
    /// not use the result)
    TypeChk(ValId, Box<super::types::TChk>),
    /// JS unary operators (ToNumber / ToBoolean semantics inside)
    Unary(UnOp, ValId),
    /// JS binary operators, full semantics (Add = string concatenation or numeric addition)
    Bin(BinOp, ValId, ValId),
    /// ToBoolean
    Truthy(ValId),
    /// ToNumber
    ToNum(ValId),
    /// ToString (template literal parts)
    ToStr(ValId),
    /// value is null or undefined (for `??`)
    IsNullish(ValId),
    LoadModVar(DeclId),
    StoreModVar(DeclId, ValId),
    CallDirect(DeclId, Vec<ValId>),
    /// data-driven dynamic module-graph evaluation (hir_meta.rs eval_graph; rt/tsn2_exc.h tsn2_eval_mods)
    EvalMods(Vec<hir::ModStep>),
    Builtin(Builtin, Vec<ValId>),
    /// a `__tsn2_` native of lib (src/nodelib.rs): direct C call, arguments padded with undefined to the arity
    Native(String, Vec<ValId>),
    /// object literal: keys (in source order) and their values
    NewObj(Vec<String>, Vec<ValId>),
    /// [[Get]] with a key known at compile time / a computed key
    GetProp(ValId, String),
    GetElem(ValId, ValId),
    /// [[Set]] (strict mode): object, key, value
    SetProp(ValId, String, ValId),
    SetElem(ValId, ValId, ValId),
    /// closures: a new cell (initial value), its value, an assignment, the i-th cell of this function's environment
    NewCell(ValId),
    LoadCell(ValId),
    StoreCell(ValId, ValId),
    EnvCell(u32),
    /// a slot of this function's environment that holds the captured value itself (mir_capval.rs)
    EnvVal(u32),
    /// a new function object for the nested function, capturing these cells (in its `captures` order)
    MakeClosure(DeclId, Vec<ValId>),
    /// the function object of a module-level function declaration (one per declaration)
    FuncObj(DeclId),
    /// [[Call]](f, this, args)
    Call(ValId, ValId, Vec<ValId>),
    /// [[Construct]](f, args, newTarget); the string is the callee's source text (for "x is not a constructor")
    Construct(ValId, Vec<ValId>, ValId, String),
    /// the current function's new.target (undefined when called)
    NewTarget,
    /// `o.k(...)`: [[Get]](o, k) then [[Call]] with this = o. JS gets the method before it evaluates the arguments: the last field is
    /// that [[Get]] (a LoadMethod of the same o and k, whose value only this call uses); None: nothing that could run code or
    /// throw lies between, the call gets the method itself
    CallMethod(ValId, String, Vec<ValId>, Option<ValId>),
    CallMethodElem(ValId, ValId, Vec<ValId>, Option<ValId>),
    /// the [[Get]] of a method call (see CallMethod)
    LoadMethod(ValId, String),
    LoadMethodElem(ValId, ValId),
    NewArr(Vec<ValId>),
    This,
    /// [[Get]] of a name on the global object (ReferenceError when missing)
    Global(String),
    /// regular expression literal (body, flags): a new RegExp object each evaluation (compiled code cached per site)
    RegExpLit(String, String),
    /// class semantics (mir_class.rs)
    Class(ClassOp, Vec<ValId>),
    /// destructuring / spread / iteration primitives (hir_pattern.rs)
    Prim(hir::Prim, Vec<ValId>),
    // ---- exceptions, generators, async (mir_exc.rs) ----
    /// the exception being handled (first instruction of a handler block: takes the pending exception)
    CatchValue,
    /// at a resume block of a generator / async function: how it was resumed (0 next / fulfilled, 1 throw / rejected,
    /// 2 return) and the value it was resumed with
    ResumeKind,
    ResumeVal,
    /// `yield*`: GetIterator of the operand (sync or async by the function kind)
    DelegateIter(ValId),
    /// `yield*`: one step of the inner iterator — next / throw / return (by kind) with the value; the result object, or
    /// for a `return` / `throw` the inner iterator does not have, the spec's fallback (mir_exc.rs)
    DelegateStep(ValId, ValId, ValId),
}

/// Where an exception raised by an instruction goes: it cannot raise one, out of the function, or to a handler block
/// (with the block's arguments: the values of the variables live there at the point of the throw).
#[derive(Clone, Debug, Default)]
pub enum Exc {
    #[default]
    None,
    Ret,
    To(BlockId, Vec<ValId>),
}

#[derive(Clone, Debug)]
pub struct Inst {
    pub dst: ValId,
    pub op: Op,
    /// the checker's view of the value: a hint for predictions only
    pub hint: HTy,
    /// may throw → its exception edge (design §3.1 `Inst.exc`, decision §8.1)
    pub exc: Exc,
    /// source offset of the operation (error locations); u32::MAX when none
    pub src: u32,
}

#[derive(Clone, Debug)]
pub enum Term {
    Jump(BlockId, Vec<ValId>),
    /// condition must be a Bool value
    Branch(ValId, BlockId, Vec<ValId>, BlockId, Vec<ValId>),
    Return(ValId),
    Unreachable,
    /// `throw v` at source offset: to the handler (Exc::To) or out of the function (Exc::Ret)
    Throw(ValId, Exc, u32),
    /// suspend a generator with a value / an async function on a value; resume continues at `resume` (whose first
    /// instructions read ResumeKind / ResumeVal)
    Yield { val: ValId, resume: BlockId },
    Await { val: ValId, resume: BlockId },
}

#[derive(Clone, Debug)]
pub struct Block {
    pub params: Vec<ValId>,
    pub insts: Vec<Inst>,
    pub term: Term,
}

#[derive(Clone, Debug)]
pub struct Func {
    pub id: DeclId,
    pub name: String,
    pub nparams: u32,
    pub blocks: Vec<Block>,
    /// type of every value (index = ValId)
    pub tys: Vec<MTy>,
    pub is_init: bool,
    pub kind: hir::FnKind,
    /// the last parameter receives the remaining arguments as an array
    pub rest: bool,
    /// constructors: expected own keys of an instance (inline-capacity hint, never semantics)
    pub inst_hint: u32,
    pub length: u32,
    /// number of environment cells (nested functions only)
    pub ncaptures: u32,
    /// generator / async function: suspends at Yield / Await (mir_exc.rs)
    pub gk: hir::GenKind,
    /// the source locations its instructions name (error reports; mir_exc.rs)
    pub locs: Vec<exc::Loc>,
}

pub struct Program {
    pub funcs: Vec<Func>,
    pub module_vars: Vec<DeclId>,
}

pub type Res<T> = Result<T, String>;

pub fn build_module(m: &hir::Module) -> Res<Program> {
    let mut funcs = Vec::new();
    let ctx = std::rc::Rc::new(exc::Ctx::new(m));
    for f in &m.funcs {
        Builder::run(f, false, &ctx, &mut funcs)?;
    }
    // top-level await: the module body is an async function (its promise: check_tla)
    let gk = if m.init_async { hir::GenKind::Async } else { hir::GenKind::None };
    let init = hir::HFunc { id: hir::init_id(&m.path), kind: hir::FnKind::Init, inst_hint: 0, length: 0, name: "<module init>".into(), params: vec![], rest: false, body: m.init.clone(), captures: vec![], gk };
    Builder::run(&init, true, &ctx, &mut funcs)?;
    Ok(Program { funcs, module_vars: m.module_vars.clone() })
}

enum PlaceV {
    Var(Var),
    Priv(ValId, ValId, DeclId),
    /// home, key, receiver
    Super(ValId, ValId, ValId),
    Prop(ValId, String),
    Elem(ValId, ValId),
    Typed(Box<PlaceV>, Box<super::types::TChk>),
}

struct Builder {
    f: Func,
    cur: BlockId,
    preds: Vec<Vec<BlockId>>,
    sealed: FxHashSet<BlockId>,
    defs: FxHashMap<(DeclId, BlockId), ValId>,
    incomplete: FxHashMap<BlockId, Vec<(DeclId, ValId)>>,
    /// (break target, continue target)
    loops: Vec<(BlockId, BlockId)>,
    /// labels in scope: (name, break target, continue target of a labeled loop)
    labels: Vec<(String, BlockId, Option<BlockId>)>,
    /// a label waiting for the loop it labels
    pending_label: Option<String>,
    done: bool,
    /// nested functions built while building this one
    nested: Vec<Func>,
    /// exception handler blocks of the enclosing try statements (innermost last)
    handlers: Vec<BlockId>,
    /// enclosing finally blocks (mir_exc.rs): completions leaving them are routed through
    fins: Vec<exc::Fin>,
    /// source offset given to the instructions being emitted
    src: u32,
    /// builder-internal variables (finally completion records, yield* state): numbered per function
    ntmp: u64,
    ctx: std::rc::Rc<exc::Ctx>,
    /// variables held in cells (a read in a block no path reaches gets a cell too: see read_in)
    cell_vars: FxHashSet<DeclId>,
}

impl Builder {
    fn run(h: &hir::HFunc, is_init: bool, ctx: &std::rc::Rc<exc::Ctx>, out: &mut Vec<Func>) -> Res<()> {
        let mut b = Builder {
            f: Func {
                id: h.id,
                name: h.name.clone(),
                nparams: h.params.len() as u32,
                blocks: Vec::new(),
                tys: Vec::new(),
                is_init,
                kind: h.kind,
                rest: h.rest,
                inst_hint: h.inst_hint,
                length: h.length,
                ncaptures: h.captures.len() as u32,
                gk: h.gk,
                locs: Vec::new(),
            },
            cur: 0,
            preds: Vec::new(),
            sealed: FxHashSet::default(),
            defs: FxHashMap::default(),
            incomplete: FxHashMap::default(),
            loops: Vec::new(),
            labels: Vec::new(),
            pending_label: None,
            done: false,
            nested: Vec::new(),
            handlers: Vec::new(),
            fins: Vec::new(),
            src: u32::MAX,
            ntmp: 0,
            ctx: ctx.clone(),
            cell_vars: FxHashSet::default(),
        };
        let entry = b.new_block();
        b.seal(entry);
        b.cur = entry;
        for (i, &d) in h.captures.iter().enumerate() {
            let c = b.emit(Op::EnvCell(i as u32), HTy::Other);
            b.write(d, c);
        }
        for (i, &p) in h.params.iter().enumerate() {
            let v = b.emit(Op::Param(i as u32), HTy::Other);
            match p {
                Var::Local(d) => b.write(d, v),
                Var::Cell(d) => {
                    let c = b.emit(Op::NewCell(v), HTy::Other);
                    b.write(d, c);
                }
                Var::Module(_) => unreachable!("parameter as module variable"),
            }
        }
        b.stmts(&h.body)?;
        if !b.done {
            let u = b.konst(Const::Undef);
            b.do_return(u);
        }
        b.infer_types();
        b.f.locs = ctx.used(&mut b.f);
        out.push(b.f);
        out.extend(b.nested);
        Ok(())
    }

    // ---- blocks and SSA ----
    fn new_block(&mut self) -> BlockId {
        self.f.blocks.push(Block { params: Vec::new(), insts: Vec::new(), term: Term::Unreachable });
        self.preds.push(Vec::new());
        (self.f.blocks.len() - 1) as BlockId
    }
    fn new_val(&mut self, t: MTy) -> ValId {
        self.f.tys.push(t);
        (self.f.tys.len() - 1) as ValId
    }
    fn emit(&mut self, op: Op, hint: HTy) -> ValId {
        let t = op_ty(&op);
        let v = self.new_val(t);
        if self.done {
            // dead code after return/break: keep building into a fresh unreachable block
            let b = self.new_block();
            self.seal(b);
            self.cur = b;
            self.done = false;
        }
        let may = exc::may_throw(&op, &self.f.tys);
        let exc = match (may, self.handlers.last()) {
            (false, _) => Exc::None,
            (true, None) => Exc::Ret,
            (true, Some(&h)) => Exc::To(h, Vec::new()),
        };
        let split = matches!(exc, Exc::To(..));
        self.f.blocks[self.cur as usize].insts.push(Inst { dst: v, op, hint, exc, src: self.src });
        if split {
            // the handler sees the variables as they were before this instruction: end the block here
            let h = *self.handlers.last().unwrap();
            self.preds[h as usize].push(self.cur);
            let next = self.new_block();
            self.terminate(Term::Jump(next, Vec::new()));
            self.seal(next);
            self.switch_to(next);
        }
        v
    }
    fn konst(&mut self, c: Const) -> ValId {
        self.emit(Op::Const(c), HTy::Other)
    }
    fn terminate(&mut self, t: Term) {
        if self.done {
            return;
        }
        let succ: Vec<BlockId> = match &t {
            Term::Jump(b, _) => vec![*b],
            Term::Branch(_, a, _, b, _) => vec![*a, *b],
            Term::Throw(_, Exc::To(h, _), _) => vec![*h],
            Term::Yield { resume, .. } | Term::Await { resume, .. } => vec![*resume],
            _ => vec![],
        };
        for s in succ {
            self.preds[s as usize].push(self.cur);
        }
        self.f.blocks[self.cur as usize].term = t;
        self.done = true;
    }
    fn jump(&mut self, to: BlockId) {
        self.terminate(Term::Jump(to, Vec::new()));
    }
    fn switch_to(&mut self, b: BlockId) {
        self.cur = b;
        self.done = false;
    }
    fn write(&mut self, v: DeclId, val: ValId) {
        if self.f.tys[val as usize] == MTy::Cell {
            self.cell_vars.insert(v);
        }
        self.defs.insert((v, self.cur), val);
    }
    fn read(&mut self, v: DeclId) -> ValId {
        self.read_in(v, self.cur)
    }
    fn read_in(&mut self, v: DeclId, b: BlockId) -> ValId {
        if let Some(&x) = self.defs.get(&(v, b)) {
            return x;
        }
        let x = if !self.sealed.contains(&b) {
            let p = self.add_param(b);
            self.incomplete.entry(b).or_default().push((v, p));
            p
        } else if self.preds[b as usize].len() == 1 {
            let p = self.preds[b as usize][0];
            self.read_in(v, p)
        } else if self.preds[b as usize].is_empty() {
            // read before any definition on this path (TDZ / uninitialized var): undefined
            let save = (self.cur, self.done);
            self.cur = b;
            self.done = false;
            let u = Inst { dst: self.new_val(MTy::V), op: Op::Const(Const::Undef), hint: HTy::Other, exc: Exc::None, src: u32::MAX };
            let mut d = u.dst;
            self.f.blocks[b as usize].insts.insert(0, u);
            if self.cell_vars.contains(&v) {
                // a cell variable read where no path reaches (code after a throw): a cell, so the block stays well typed
                let c = Inst { dst: self.new_val(MTy::Cell), op: Op::NewCell(d), hint: HTy::Other, exc: Exc::None, src: u32::MAX };
                d = c.dst;
                self.f.blocks[b as usize].insts.insert(1, c);
            }
            (self.cur, self.done) = save;
            d
        } else {
            let p = self.add_param(b);
            self.defs.insert((v, b), p);
            self.add_phi_operands(v, b);
            p
        };
        self.defs.insert((v, b), x);
        x
    }
    fn add_param(&mut self, b: BlockId) -> ValId {
        let p = self.new_val(MTy::V);
        self.f.blocks[b as usize].params.push(p);
        p
    }
    fn add_phi_operands(&mut self, v: DeclId, b: BlockId) {
        for p in self.preds[b as usize].clone() {
            let val = self.read_in(v, p);
            if exc::push_exc_arg(&mut self.f.blocks[p as usize], b, val) {
                continue;
            }
            match &mut self.f.blocks[p as usize].term {
                Term::Jump(t, args) if *t == b => args.push(val),
                Term::Branch(_, t, ta, f, fa) => {
                    if *t == b {
                        ta.push(val);
                    }
                    if *f == b {
                        fa.push(val);
                    }
                }
                _ => unreachable!("predecessor without an edge"),
            }
        }
    }
    fn seal(&mut self, b: BlockId) {
        if let Some(list) = self.incomplete.remove(&b) {
            for (v, _p) in list {
                self.add_phi_operands(v, b);
            }
        }
        self.sealed.insert(b);
    }

    // ---- statements ----
    fn stmts(&mut self, ss: &[HStmt]) -> Res<()> {
        for s in ss {
            self.stmt(s)?;
        }
        Ok(())
    }
    fn stmt(&mut self, s: &HStmt) -> Res<()> {
        match s {
            HStmt::Let(v, init) => {
                let val = match init {
                    Some(e) => self.expr(e)?,
                    None => self.konst(Const::Undef),
                };
                self.assign(*v, val);
            }
            HStmt::Expr(e) => {
                self.expr(e)?;
            }
            HStmt::Cells(ds) => {
                for &d in ds {
                    let u = self.konst(Const::Undef);
                    let c = self.emit(Op::NewCell(u), HTy::Other);
                    self.write(d, c);
                }
            }
            HStmt::Block(b) => self.stmts(b)?,
            HStmt::If(c, t, e) => {
                let (bt, be, join) = (self.new_block(), self.new_block(), self.new_block());
                self.branch(c, bt, be)?;
                self.seal(bt);
                self.seal(be);
                self.switch_to(bt);
                self.stmts(t)?;
                self.jump(join);
                self.switch_to(be);
                self.stmts(e)?;
                self.jump(join);
                self.seal(join);
                self.switch_to(join);
                if self.preds[join as usize].is_empty() {
                    self.done = true;
                }
            }
            HStmt::Loop { cond, body, step, test_first, per_iter } => {
                let (head, bodyb, stepb, exit) = (self.new_block(), self.new_block(), self.new_block(), self.new_block());
                self.fresh_cells(per_iter);
                self.jump(if *test_first { head } else { bodyb });
                // head: test
                self.switch_to(head);
                match cond {
                    Some(c) => self.branch(c, bodyb, exit)?,
                    None => self.jump(bodyb),
                }
                // body
                self.loops.push((exit, stepb));
                let lab = self.pending_label.take();
                if let Some(l) = &lab {
                    self.labels.push((l.clone(), exit, Some(stepb)));
                }
                self.switch_to(bodyb);
                self.stmts(body)?;
                self.jump(stepb);
                self.loops.pop();
                if lab.is_some() {
                    self.labels.pop();
                }
                self.seal(bodyb);
                self.seal(stepb);
                self.switch_to(stepb);
                if self.preds[stepb as usize].is_empty() {
                    self.done = true;
                }
                self.fresh_cells(per_iter);
                if let Some(e) = step {
                    self.expr(e)?;
                }
                self.jump(head);
                self.seal(head);
                self.seal(exit);
                self.switch_to(exit);
                if self.preds[exit as usize].is_empty() {
                    self.done = true;
                }
            }
            HStmt::Return(e) => match e {
                Some(e) => {
                    let v = self.expr(e)?;
                    self.stmt_return(v);
                }
                // a bare `return;` has no operand to await, also in an async generator (14.10.1)
                None => {
                    let v = self.konst(Const::Undef);
                    self.do_return(v);
                }
            },
            HStmt::Break => {
                let li = self.loops.len().checked_sub(1).ok_or("break outside a loop")?;
                self.do_loop_jump(li, true);
            }
            HStmt::Continue => {
                let mut li = self.loops.len().checked_sub(1).ok_or("continue outside a loop")?;
                // a switch's entry copies the continue target of its loop: continue belongs to the loop itself (a finally
                // between the switch and the loop must run)
                while li > 0 && self.loops[li].1 == self.loops[li - 1].1 {
                    li -= 1;
                }
                self.do_loop_jump(li, false);
            }
            HStmt::Throw(..) | HStmt::Try { .. } => self.exc_stmt(s)?,
            HStmt::Switch { disc, cases } => self.switch(disc, cases)?,
            HStmt::Labeled { label, body, is_loop } => self.labeled(label, body, *is_loop)?,
            HStmt::BreakLabel(l) => self.break_label(l, false)?,
            HStmt::ContinueLabel(l) => self.break_label(l, true)?,
        }
        Ok(())
    }

    /// CreatePerIterationEnvironment: each captured loop variable moves to a new cell holding its current value.
    fn fresh_cells(&mut self, ds: &[DeclId]) {
        if self.done {
            return;
        }
        for &d in ds {
            let cur = self.read(d);
            let v = self.emit(Op::LoadCell(cur), HTy::Other);
            let c = self.emit(Op::NewCell(v), HTy::Other);
            self.write(d, c);
        }
    }

    fn assign(&mut self, v: Var, val: ValId) {
        match v {
            Var::Local(d) => self.write(d, val),
            Var::Cell(d) => {
                let c = self.read(d);
                self.emit(Op::StoreCell(c, val), HTy::Other);
            }
            Var::Module(d) => {
                self.emit(Op::StoreModVar(d, val), HTy::Other);
            }
        }
    }
    fn load(&mut self, v: Var, hint: HTy) -> ValId {
        match v {
            Var::Local(d) => self.read(d),
            Var::Cell(d) => {
                let c = self.read(d);
                self.emit(Op::LoadCell(c), hint)
            }
            Var::Module(d) => self.emit(Op::LoadModVar(d), hint),
        }
    }

    /// Evaluate a place's object and key (once).
    fn place(&mut self, p: &Place) -> Res<PlaceV> {
        Ok(match p {
            Place::Var(v) => PlaceV::Var(*v),
            Place::Typed(p, c) => PlaceV::Typed(Box::new(self.place(p)?), c.clone()),
            Place::Priv(o, n) => {
                let ov = self.expr(o)?;
                let nv = self.expr(n)?;
                PlaceV::Priv(ov, nv, class::priv_decl(n)?)
            }
            Place::Super(home, k, recv) => {
                let r = self.expr(recv)?;
                let kv = match k {
                    Key::Name(n) => self.konst(Const::Str(n.clone())),
                    Key::Expr(e) => self.expr(e)?,
                };
                let hv = self.expr(home)?;
                PlaceV::Super(hv, kv, r)
            }
            Place::Prop(o, Key::Name(n)) => PlaceV::Prop(self.expr(o)?, n.clone()),
            Place::Prop(o, Key::Expr(e)) => {
                let ov = self.expr(o)?;
                let kv = self.expr(e)?;
                PlaceV::Elem(ov, kv)
            }
        })
    }
    fn read_place(&mut self, p: &PlaceV, hint: HTy) -> ValId {
        match p {
            PlaceV::Var(v) => self.load(*v, hint),
            PlaceV::Priv(o, n, d) => self.emit(Op::Class(ClassOp::PrivGet(*d), vec![*o, *n]), hint),
            PlaceV::Super(hm, k, r) => self.emit(Op::Class(ClassOp::GetSuper, vec![*hm, *k, *r]), hint),
            PlaceV::Prop(o, n) => self.emit(Op::GetProp(*o, n.clone()), hint),
            PlaceV::Elem(o, k) => self.emit(Op::GetElem(*o, *k), hint),
            PlaceV::Typed(p, c) => {
                let v = self.read_place(p, hint);
                self.type_chk(v, c, hint)
            }
        }
    }
    fn write_place(&mut self, p: &PlaceV, val: ValId) {
        match p {
            PlaceV::Typed(p, _) => self.write_place(p, val),
            PlaceV::Var(v) => self.assign(*v, val),
            PlaceV::Priv(o, n, d) => {
                self.emit(Op::Class(ClassOp::PrivSet(*d), vec![*o, *n, val]), HTy::Other);
            }
            PlaceV::Super(hm, k, r) => {
                self.emit(Op::Class(ClassOp::SetSuper, vec![*hm, *k, val, *r]), HTy::Other);
            }
            PlaceV::Prop(o, n) => {
                self.emit(Op::SetProp(*o, n.clone(), val), HTy::Other);
            }
            PlaceV::Elem(o, k) => {
                self.emit(Op::SetElem(*o, *k, val), HTy::Other);
            }
        }
    }

    /// A type fact's check point (src/types.rs): the checked value (debug builds: the value itself).
    fn type_chk(&mut self, v: ValId, c: &super::types::TChk, hint: HTy) -> ValId {
        let save = std::mem::replace(&mut self.src, c.off);
        let d = self.emit(Op::TypeChk(v, Box::new(c.clone())), hint);
        self.src = save;
        if c.mode.debug() { v } else { d }
    }

    /// To block `yes` or `no` by an expression's ToBoolean: the operands of `&&`, `||` and `!` are conditions themselves.
    fn branch(&mut self, e: &HExpr, yes: BlockId, no: BlockId) -> Res<()> {
        match &e.k {
            EK::Logical { and, a, b } => {
                let m = self.new_block();
                if *and {
                    self.branch(a, m, no)?;
                } else {
                    self.branch(a, yes, m)?;
                }
                self.seal(m);
                self.switch_to(m);
                self.branch(b, yes, no)
            }
            EK::Unary(UnOp::Not, x) => self.branch(x, no, yes),
            EK::Loc(off, x) if matches!(x.k, EK::Logical { .. } | EK::Unary(UnOp::Not, _) | EK::Loc(..)) => {
                let save = std::mem::replace(&mut self.src, *off);
                let r = self.branch(x, yes, no);
                self.src = save;
                r
            }
            _ => {
                let cv = self.cond(e)?;
                self.terminate(Term::Branch(cv, yes, vec![], no, vec![]));
                Ok(())
            }
        }
    }

    /// An expression used as a condition: its ToBoolean.
    fn cond(&mut self, e: &HExpr) -> Res<ValId> {
        let v = self.expr(e)?;
        Ok(if self.f.tys[v as usize] == MTy::Bool { v } else { self.emit(Op::Truthy(v), HTy::Bool) })
    }

    /// Two-way value merge: run `a` in one block and `b` in another, join with one block parameter.
    fn merge(&mut self, cv: ValId, a: impl FnOnce(&mut Self) -> Res<ValId>, b: impl FnOnce(&mut Self) -> Res<ValId>) -> Res<ValId> {
        let (ba, bb) = (self.new_block(), self.new_block());
        self.terminate(Term::Branch(cv, ba, vec![], bb, vec![]));
        self.join(ba, bb, a, b)
    }

    /// The two blocks of `merge`, and its end.
    fn join(&mut self, ba: BlockId, bb: BlockId, a: impl FnOnce(&mut Self) -> Res<ValId>, b: impl FnOnce(&mut Self) -> Res<ValId>) -> Res<ValId> {
        let join = self.new_block();
        self.seal(ba);
        self.seal(bb);
        let r = self.new_val(MTy::V);
        self.f.blocks[join as usize].params.push(r);
        self.switch_to(ba);
        let va = a(self)?;
        self.terminate(Term::Jump(join, vec![va]));
        self.switch_to(bb);
        let vb = b(self)?;
        self.terminate(Term::Jump(join, vec![vb]));
        self.seal(join);
        self.switch_to(join);
        Ok(r)
    }

    fn expr(&mut self, e: &HExpr) -> Res<ValId> {
        let h = e.ty;
        Ok(match &e.k {
            EK::Num(n) => self.konst(Const::Num(*n)),
            EK::BigInt(d) => self.konst(Const::BigInt(d.clone())),
            EK::Str(s) => self.konst(Const::Str(s.clone())),
            EK::Bool(b) => self.konst(Const::Bool(*b)),
            EK::Undef => self.konst(Const::Undef),
            EK::Null => self.konst(Const::Null),
            EK::Read(v) => self.load(*v, h),
            EK::Assign(place, op, x) => {
                let p = self.place(place)?;
                let val = match op {
                    None => self.expr(x)?,
                    Some(o) => {
                        let cur = self.read_place(&p, HTy::Other);
                        let r = self.expr(x)?;
                        self.emit(Op::Bin(*o, cur, r), h)
                    }
                };
                self.write_place(&p, val);
                val
            }
            EK::Update { place, inc, prefix } => {
                let p = self.place(place)?;
                let old = self.read_place(&p, HTy::Other);
                let oldn = self.emit(Op::Unary(UnOp::ToNumeric, old), HTy::Num);
                let new = self.emit(Op::Unary(if *inc { UnOp::Inc } else { UnOp::Dec }, oldn), HTy::Num);
                self.write_place(&p, new);
                if *prefix { new } else { oldn }
            }
            EK::Get(o, k) => {
                let ov = self.expr(o)?;
                match k {
                    Key::Name(n) => self.emit(Op::GetProp(ov, n.clone()), h),
                    Key::Expr(e) => {
                        let kv = self.expr(e)?;
                        self.emit(Op::GetElem(ov, kv), h)
                    }
                }
            }
            EK::Object(props) => {
                let mut keys = Vec::new();
                let mut vals = Vec::new();
                let mut computed = Vec::new();
                for (k, v) in props {
                    match k {
                        Key::Name(n) if computed.is_empty() => {
                            keys.push(n.clone());
                            vals.push(self.expr(v)?);
                        }
                        _ => computed.push((k, v)),
                    }
                }
                let o = self.emit(Op::NewObj(keys, vals), h);
                // members after the first computed key are defined one by one, in order
                for (k, v) in computed {
                    match k {
                        Key::Name(n) => {
                            let vv = self.expr(v)?;
                            self.emit(Op::SetProp(o, n.clone(), vv), HTy::Other);
                        }
                        Key::Expr(e) => {
                            let kv = self.expr(e)?;
                            let vv = self.expr(v)?;
                            self.emit(Op::SetElem(o, kv, vv), HTy::Other);
                        }
                    }
                }
                o
            }
            EK::Unary(op, x) => {
                let v = self.expr(x)?;
                self.emit(Op::Unary(*op, v), h)
            }
            EK::Bin(op, a, b) => {
                let va = self.expr(a)?;
                let vb = self.expr(b)?;
                // a comparison of two values the checker types as BigInt: the hint names the operands' type (FuncPred::big)
                let h = if super::lir_big::cmp(*op) && a.ty == HTy::Big && b.ty == HTy::Big { HTy::Big } else { h };
                self.emit(Op::Bin(*op, va, vb), h)
            }
            EK::Logical { and, a, b } => {
                let va = self.expr(a)?;
                let t = self.emit(Op::Truthy(va), HTy::Bool);
                let b = (**b).clone();
                if *and {
                    self.merge(t, |s| s.expr(&b), |_| Ok(va))?
                } else {
                    self.merge(t, |_| Ok(va), |s| s.expr(&b))?
                }
            }
            EK::Nullish(a, b) => {
                let va = self.expr(a)?;
                let t = self.emit(Op::IsNullish(va), HTy::Bool);
                let b = (**b).clone();
                self.merge(t, |s| s.expr(&b), |_| Ok(va))?
            }
            EK::Cond(c, a, b) => {
                let (ba, bb) = (self.new_block(), self.new_block());
                self.branch(c, ba, bb)?;
                let (a, b) = ((**a).clone(), (**b).clone());
                self.join(ba, bb, |s| s.expr(&a), |s| s.expr(&b))?
            }
            EK::Seq(a, b) => {
                self.expr(a)?;
                self.expr(b)?
            }
            EK::Call(hir::Callee::Value(fe), args) => {
                let fv = self.expr(fe)?;
                let mut vs = Vec::new();
                for a in args {
                    vs.push(self.expr(a)?);
                }
                let u = self.konst(Const::Undef);
                self.emit(Op::Call(fv, u, vs), h)
            }
            EK::Func(hf) => {
                let mut nested = Vec::new();
                let ctx = self.ctx.clone();
                Builder::run(hf, false, &ctx, &mut nested)?;
                self.nested.extend(nested);
                let cells: Vec<ValId> = hf.captures.iter().map(|&d| self.read(d)).collect();
                self.emit(Op::MakeClosure(hf.id, cells), h)
            }
            EK::FuncRef(d) => self.emit(Op::FuncObj(*d), h),
            EK::Block(ss, v) => {
                self.stmts(ss)?;
                self.expr(v)?
            }
            EK::Class(c) => self.class_expr(c, h)?,
            EK::LogicalAssign { place, kind, v } => self.logical_assign(place, *kind, v, h)?,
            EK::CallThis { f, this, args } => {
                let fv = self.expr(f)?;
                let tv = self.expr(this)?;
                let mut vs = Vec::new();
                for a in args {
                    vs.push(self.expr(a)?);
                }
                self.emit(Op::Call(fv, tv, vs), h)
            }
            EK::Prim(p, args) => {
                let mut vs = Vec::new();
                for a in args {
                    vs.push(self.expr(a)?);
                }
                self.emit(Op::Prim(*p, vs), h)
            }
            EK::This => self.emit(Op::This, h),
            EK::Global(n) => self.emit(Op::Global(n.clone()), h),
            EK::RegExp(b, fl) => self.emit(Op::RegExpLit(b.clone(), fl.clone()), h),
            EK::NewTarget => self.emit(Op::NewTarget, h),
            EK::New(fe, args, text) => {
                let fv = self.expr(fe)?;
                let mut vs = Vec::new();
                for a in args {
                    vs.push(self.expr(a)?);
                }
                self.emit(Op::Construct(fv, vs, fv, text.clone()), h)
            }
            EK::Array(els) => {
                let mut vs = Vec::new();
                for e in els {
                    vs.push(self.expr(e)?);
                }
                self.emit(Op::NewArr(vs), h)
            }
            EK::Call(hir::Callee::Method(oe, k), args) => {
                let ov = self.expr(oe)?;
                let kv = match k {
                    Key::Name(_) => None,
                    Key::Expr(e) => Some(self.expr(e)?),
                };
                // (arguments that only read values: whether the method is got before or after them cannot be seen)
                let m = match (k, kv) {
                    _ if args.iter().all(inert_arg) => None,
                    (Key::Name(n), _) => Some(self.emit(Op::LoadMethod(ov, n.clone()), HTy::Other)),
                    (_, Some(kv)) => Some(self.emit(Op::LoadMethodElem(ov, kv), HTy::Other)),
                    _ => unreachable!(),
                };
                let mut vs = Vec::new();
                for a in args {
                    vs.push(self.expr(a)?);
                }
                match (k, kv) {
                    (Key::Name(n), _) => self.emit(Op::CallMethod(ov, n.clone(), vs, m), h),
                    (_, Some(kv)) => self.emit(Op::CallMethodElem(ov, kv, vs, m), h),
                    _ => unreachable!(),
                }
            }
            EK::Call(callee, args) => {
                let mut vs = Vec::new();
                for a in args {
                    vs.push(self.expr(a)?);
                }
                match callee {
                    hir::Callee::Func(d) => self.emit(Op::CallDirect(*d, vs), h),
                    hir::Callee::Builtin(b) => self.emit(Op::Builtin(b.clone(), vs), h),
                    hir::Callee::Native(name, np) => {
                        while vs.len() < *np as usize {
                            vs.push(self.konst(Const::Undef));
                        }
                        // lib `__tsn2_callN(f, thisArg, …)`: [[Call]] with an explicit this (lib/js/array.ts)
                        if name.starts_with("__tsn2_call") && vs.len() >= 2 {
                            return Ok(self.emit(Op::Call(vs[0], vs[1], vs[2..].to_vec()), h));
                        }
                        self.emit(Op::Native(name.clone(), vs), h)
                    }
                    hir::Callee::Value(_) | hir::Callee::Method(..) => unreachable!(),
                }
            }
            EK::TypeChk(x, c) => {
                let v = self.expr(x)?;
                self.type_chk(v, c, h)
            }
            EK::EvalMods(steps) => self.emit(Op::EvalMods(steps.clone()), HTy::Other),
            EK::Yield(..) | EK::Await(_) | EK::Loc(..) => self.exc_expr(e)?,
            EK::Template(parts, exprs) => {
                let mut acc = self.konst(Const::Str(parts[0].clone()));
                for (i, x) in exprs.iter().enumerate() {
                    let v = self.expr(x)?;
                    let s = self.emit(Op::ToStr(v), HTy::Str);
                    acc = self.emit(Op::Bin(BinOp::Add, acc, s), HTy::Str);
                    if !parts[i + 1].is_empty() {
                        let p = self.konst(Const::Str(parts[i + 1].clone()));
                        acc = self.emit(Op::Bin(BinOp::Add, acc, p), HTy::Str);
                    }
                }
                acc
            }
        })
    }

    /// Value types as a least fixpoint: block parameters get the join of their incoming values, `+` of two F64 is F64
    /// (bottom = not yet known, then F64/Bool, then V).
    fn infer_types(&mut self) {
        let n = self.f.tys.len();
        let mut ty: Vec<Option<MTy>> = self.f.tys.iter().map(|t| Some(*t)).collect();
        let mut incoming: FxHashMap<ValId, Vec<ValId>> = FxHashMap::default();
        let mut adds: Vec<(ValId, ValId, ValId)> = Vec::new();
        // Number-or-BigInt operations: a Number when an operand is known not to be a BigInt (a BigInt meeting a Number
        // throws), otherwise unknown
        let mut numerics: Vec<(ValId, ValId, Option<ValId>)> = Vec::new();
        for b in &self.f.blocks {
            for &p in &b.params {
                ty[p as usize] = None;
            }
            for i in &b.insts {
                if let Op::Bin(BinOp::Add, x, y) = i.op {
                    ty[i.dst as usize] = None;
                    adds.push((i.dst, x, y));
                }
                match i.op {
                    Op::Bin(BinOp::Sub | BinOp::Mul | BinOp::Div | BinOp::Mod | BinOp::Exp | BinOp::BitAnd | BinOp::BitOr | BinOp::BitXor | BinOp::Shl | BinOp::Shr, x, y) => {
                        ty[i.dst as usize] = None;
                        numerics.push((i.dst, x, Some(y)));
                    }
                    Op::Unary(UnOp::Neg | UnOp::BitNot | UnOp::Inc | UnOp::Dec | UnOp::ToNumeric, x) => {
                        ty[i.dst as usize] = None;
                        numerics.push((i.dst, x, None));
                    }
                    _ => {}
                }
            }
            let edges = edges(b);
            for (t, args) in edges {
                for (i, &a) in args.iter().enumerate() {
                    incoming.entry(self.f.blocks[t as usize].params[i]).or_default().push(a);
                }
            }
        }
        let join = |x: Option<MTy>, y: Option<MTy>| match (x, y) {
            (x, None) => x,
            (None, y) => y,
            (Some(a), Some(b)) if a == b => Some(a),
            _ => Some(MTy::V),
        };
        loop {
            let mut changed = false;
            for (&p, ins) in &incoming {
                let acc = ins.iter().fold(None, |acc, &a| join(acc, ty[a as usize]));
                if ty[p as usize] != acc {
                    ty[p as usize] = acc;
                    changed = true;
                }
            }
            for &(d, x, y) in &numerics {
                let known = |t: Option<MTy>| matches!(t, Some(MTy::F64 | MTy::Bool));
                let tx = ty[x as usize];
                let ty_y = y.map(|y| ty[y as usize]);
                let r = if known(tx) || ty_y.is_some_and(known) {
                    Some(MTy::F64)
                } else if tx.is_none() || ty_y.is_some_and(|t| t.is_none()) {
                    None
                } else {
                    Some(MTy::V)
                };
                if ty[d as usize] != r {
                    ty[d as usize] = r;
                    changed = true;
                }
            }
            for &(d, x, y) in &adds {
                let r = match (ty[x as usize], ty[y as usize]) {
                    (Some(MTy::F64), Some(MTy::F64)) => Some(MTy::F64),
                    (None, _) | (_, None) => None,
                    _ => Some(MTy::V),
                };
                if ty[d as usize] != r {
                    ty[d as usize] = r;
                    changed = true;
                }
            }
            if !changed {
                break;
            }
        }
        for v in 0..n {
            self.f.tys[v] = ty[v].unwrap_or(MTy::V);
        }
    }
}

/// An argument whose evaluation runs no code, throws nothing, writes nothing and reads nothing that running code could write.
fn inert_arg(e: &HExpr) -> bool {
    match &e.k {
        EK::Num(_) | EK::BigInt(_) | EK::Str(_) | EK::Bool(_) | EK::Undef | EK::Null | EK::Func(_) | EK::FuncRef(_) | EK::NewTarget | EK::This => true,
        // (a cell or module variable may be written by a getter that gives the method)
        EK::Read(v) => matches!(v, Var::Local(_)),
        EK::Array(xs) => xs.iter().all(inert_arg),
        EK::Loc(_, x) | EK::Unary(UnOp::Not | UnOp::Typeof, x) => inert_arg(x),
        _ => false,
    }
}

/// The type an operation guarantees by its semantics.
pub fn op_ty(op: &Op) -> MTy {
    match op {
        Op::Const(Const::Num(_)) => MTy::F64,
        Op::Const(Const::Bool(_)) => MTy::Bool,
        Op::Unary(UnOp::Neg | UnOp::Plus | UnOp::BitNot, _) => MTy::F64,
        Op::Unary(UnOp::Not, _) => MTy::Bool,
        Op::Bin(BinOp::Sub | BinOp::Mul | BinOp::Div | BinOp::Mod | BinOp::Exp, _, _) => MTy::F64,
        Op::Bin(BinOp::BitAnd | BinOp::BitOr | BinOp::BitXor | BinOp::Shl | BinOp::Shr | BinOp::UShr, _, _) => MTy::F64,
        Op::Bin(BinOp::Lt | BinOp::Le | BinOp::Gt | BinOp::Ge | BinOp::StrictEq | BinOp::StrictNe | BinOp::LooseEq | BinOp::LooseNe | BinOp::InstanceOf | BinOp::In, _, _) => MTy::Bool,
        Op::Truthy(_) | Op::IsNullish(_) => MTy::Bool,
        Op::ToNum(_) => MTy::F64,
        Op::NewCell(_) | Op::EnvCell(_) => MTy::Cell,
        _ => exc::op_ty(op),
    }
}

/// Text form, for `tsn build --v2-dump mir` and tests.
pub fn print(f: &Func) -> String {
    let mut s = String::new();
    let _ = writeln!(s, "func {} ({} params)", f.name, f.nparams);
    for (bi, b) in f.blocks.iter().enumerate() {
        let ps: Vec<String> = b.params.iter().map(|p| format!("v{p}:{:?}", f.tys[*p as usize])).collect();
        let _ = writeln!(s, "  b{bi}({}):", ps.join(", "));
        for i in &b.insts {
            let _ = write!(s, "    v{}:{:?} = {:?}", i.dst, f.tys[i.dst as usize], i.op);
            match &i.exc {
                Exc::None => {}
                Exc::Ret => s.push_str("  exc ret"),
                Exc::To(h, a) => {
                    let _ = write!(s, "  exc b{h}{a:?}");
                }
            }
            s.push('\n');
        }
        let _ = writeln!(s, "    {:?}", b.term);
    }
    s
}

//! The ceiling of "assume, and stop when wrong" (docs/design-v2-ir.md §14.6 step 0; docs/REPORT-v2assume.md). An experiment
//! behind `TSN_V2_OPT=assume` (default off: nothing here runs, the generated C is the same as without this file).
//!
//! An assumption point is a MIR `Op::TypeChk` of kind `Kind::Assume` placed right after every instruction that makes a value
//! the solve may not know (a property / element read, a call's result, a parameter, a module variable, a block parameter, the
//! method a method call calls); every later use reads the point's value instead of the original, so what the point says is a
//! fact for all of them (no merge with a generic path: the check's failure stops the program).
//! - `assume=count`: the points pass the value through and count what it was (rt/tsn2_assume.h, dumped to
//!   $TSN_V2_ASM_OUT at exit); tools/v2-assume.py turns the dump into the assumption table.
//! - `assume` (+ TSN_V2_ASSUME=<table>): a point the run saw one kind of value at says so; the rest pass through. Kinds:
//!   `p<tf>` / `i` a primitive kind (an int32 number) — the solve takes it as the value's kinds (unboxed representations);
//!   `f<id>` the closure of one function — the solve takes the function's closure sites (proven call target: direct call,
//!   inlining); `h<..>` an object of one hidden class (latched at the first check, rt/tsn2_assume.h) — LIR reads and writes
//!   its own data keys at their slots without a test, and an array's elements / length without a kind test.
//!   A failing check calls tsn2_asm_fail (prints the point, aborts). A point the solve proves anyway is dropped.
//!   TSN_V2_ASSUME_KINDS=<list of prim,int,fn,hc,param,phi,call,method>: only these (the decomposition).
use super::mir::{self, Exc, Inst, MTy, Op, Term, ValId};
use super::types::{Kind, Mode, TChk};
use rustc_hash::FxHashMap;
use std::sync::OnceLock;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum M {
    Off,
    Count,
    On,
}

pub fn mode() -> M {
    static MO: OnceLock<M> = OnceLock::new();
    *MO.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let mut m = M::Off;
        for t in opt.split(',').map(str::trim) {
            match t {
                "assume=count" => m = M::Count,
                "assume" | "assume=on" | "assume=trust" => m = M::On,
                _ => {}
            }
        }
        m
    })
}

/// `assume=trust`: the facts without their checks (the ceiling of any placement of the checks: no build that checks can be
/// faster). The program is only right on the runs the table came from.
pub fn trust() -> bool {
    static T: OnceLock<bool> = OnceLock::new();
    *T.get_or_init(|| std::env::var("TSN_V2_OPT").unwrap_or_default().split(',').any(|t| t.trim() == "assume=trust"))
}

/// TSN_V2_ASSUME_SPLIT=1 (assume builds): a method call whose method has one target becomes load + point + call (the first
/// version). Default: the call stays a method call (the solve's own fused path: method check + direct call).
fn split_on() -> bool {
    static X: OnceLock<bool> = OnceLock::new();
    *X.get_or_init(|| std::env::var("TSN_V2_ASSUME_SPLIT").is_ok_and(|v| v == "1"))
}

/// TSN_V2_ASSUME_INLX=<n> (assume builds only): the ordinary callee limit of inlining times n (the decomposition's "more inlining")
pub fn inline_x() -> usize {
    static X: OnceLock<usize> = OnceLock::new();
    *X.get_or_init(|| if mode() == M::On { std::env::var("TSN_V2_ASSUME_INLX").ok().and_then(|v| v.parse().ok()).filter(|&x| x >= 1).unwrap_or(1) } else { 1 })
}

fn kinds() -> &'static Option<Vec<String>> {
    static K: OnceLock<Option<Vec<String>>> = OnceLock::new();
    K.get_or_init(|| std::env::var("TSN_V2_ASSUME_KINDS").ok().filter(|s| !s.is_empty()).map(|s| s.split(',').map(|x| x.trim().to_string()).collect()))
}
/// `k` is selected: the list names it, or names nothing of its group
fn kind_on(k: &str, group: &[&str]) -> bool {
    kinds().as_ref().is_none_or(|l| l.iter().any(|x| x == k) || !l.iter().any(|x| group.contains(&x.as_str())))
}
const KINDS: &[&str] = &["prim", "int", "fn", "hc"];
const CATS: &[&str] = &["param", "phi", "call", "method", "read", "this"];

/// A hidden class the run saw (keys in slot order with their attributes).
#[derive(Clone, Debug, PartialEq)]
pub struct Hc {
    pub id: u32,
    pub cap: u32,
    pub kind: u16,
    pub nkeys: u32,
    /// key (None: not a plain string the compiler names), attribute bits (TSN2_A_*)
    pub keys: Vec<(Option<String>, u8)>,
}

pub const K_ARRAY: u16 = 2;

impl Hc {
    /// the C expression of own data key `k`'s slot of `$0` (None: not one the fact covers); `store`: writable too
    pub fn slot(&self, k: &str, store: bool) -> Option<String> {
        let j = self.keys.iter().position(|(x, _)| x.as_deref() == Some(k))? as u32;
        let a = self.keys[j as usize].1;
        if a & 8 != 0 || (store && a & 1 != 0) {
            return None; // an accessor; read-only
        }
        let cap = self.cap;
        if self.nkeys <= cap {
            // inline; the last inline slot becomes the overflow pointer when the object grows past its capacity
            if j + 1 < cap {
                return Some(format!("tsn2_o($0)->s[{j}]"));
            }
            return None;
        }
        if j + 1 < cap {
            Some(format!("tsn2_o($0)->s[{j}]"))
        } else {
            Some(format!("((TsnV *)(uintptr_t)tsn2_o($0)->s[{}])[{}]", cap - 1, j - (cap - 1)))
        }
    }
}

#[derive(Clone, Debug, PartialEq)]
pub enum Asm {
    Count,
    /// primitive kinds (predict.rs P_* bits); int: an int32 number
    Prim(u8, bool),
    Fn(u64),
    Hc(Hc),
}

fn unhex(s: &str) -> Option<String> {
    if s.len() % 2 != 0 {
        return None;
    }
    let b: Option<Vec<u8>> = (0..s.len() / 2).map(|i| u8::from_str_radix(&s[2 * i..2 * i + 2], 16).ok()).collect();
    // latin-1 bytes
    Some(b?.into_iter().map(|c| c as char).collect())
}

/// `desc` of a point → its assumption
pub fn parse(d: &str) -> Option<Asm> {
    let (t, r) = d.split_at(1);
    Some(match t {
        "c" => Asm::Count,
        "p" => Asm::Prim(r.parse().ok()?, false),
        "i" => Asm::Prim(super::predict::P_NUM, true),
        "f" => Asm::Fn(u64::from_str_radix(r, 16).ok()?),
        "h" => {
            // h<id>;<cap>;<kind>;<nkeys>;<attr>:<hexkey or !>;...
            let mut it = r.split(';');
            let id = it.next()?.parse().ok()?;
            let cap = it.next()?.parse().ok()?;
            let kind = it.next()?.parse().ok()?;
            let nkeys = it.next()?.parse().ok()?;
            let mut keys = Vec::new();
            for k in it.filter(|x| !x.is_empty()) {
                let (a, h) = k.split_once(':')?;
                keys.push((if h == "!" { None } else { unhex(h) }, a.parse().ok()?));
            }
            Asm::Hc(Hc { id, cap, kind, nkeys, keys })
        }
        _ => return None,
    })
}

/// the assumption table (TSN_V2_ASSUME): point key → desc
fn table() -> &'static FxHashMap<String, String> {
    static T: OnceLock<FxHashMap<String, String>> = OnceLock::new();
    T.get_or_init(|| {
        let Some(p) = std::env::var("TSN_V2_ASSUME").ok().filter(|p| !p.is_empty()) else { return Default::default() };
        let Ok(t) = std::fs::read_to_string(&p) else {
            eprintln!("v2 assume: cannot read {p}");
            return Default::default();
        };
        t.lines().filter_map(|l| l.split_once('\t')).map(|(k, d)| (k.to_string(), d.to_string())).collect()
    })
}

fn point(at: String, desc: String, src: u32) -> TChk {
    TChk { tf: 0, kind: Kind::Assume, mode: Mode::Trust, known: false, off: src, at, desc, exp: String::new(), field: None }
}

/// the assumption of point `key` in this build (None: no point)
fn asm_of(key: &str, cat: &str) -> Option<(String, u8)> {
    match mode() {
        M::Off => None,
        M::Count => Some(("c".to_string(), 0)),
        M::On => {
            let d = table().get(key)?;
            let ok = match parse(d)? {
                Asm::Prim(_, true) => kind_on("int", KINDS),
                Asm::Prim(..) => kind_on("prim", KINDS),
                Asm::Fn(_) => kind_on("fn", KINDS),
                Asm::Hc(_) => kind_on("hc", KINDS),
                Asm::Count => false,
            };
            if !ok || !kind_on(cat, CATS) {
                return None;
            }
            let tf = match parse(d)? {
                Asm::Prim(tf, _) => tf,
                _ => 0,
            };
            Some((d.clone(), tf))
        }
    }
}

/// where a point is (statistics): E at the entry (a parameter, `this`: a check the caller could make), L in a loop, O elsewhere
fn pos(lp: bool, entry: bool) -> String {
    (if entry { "E" } else if lp { "L" } else { "O" }).to_string()
}

/// a value-making instruction whose value gets a point: its category
fn producer(op: &Op) -> Option<&'static str> {
    Some(match op {
        Op::GetProp(..) | Op::GetElem(..) | Op::LoadModVar(_) | Op::Global(_) | Op::Class(mir::ClassOp::PrivGet(_), _) => "read",
        Op::Call(..) | Op::CallMethod(..) | Op::CallMethodElem(..) | Op::CallDirect(..) | Op::Native(..) | Op::Prim(..) => "call",
        Op::Param(_) => "param",
        Op::This => "this",
        _ => return None,
    })
}

/// Before the solve: the points (count builds: everywhere; assume builds: where the table says one kind).
pub fn insert(funcs: &mut [mir::Func]) {
    if mode() == M::Off {
        return;
    }
    use rayon::prelude::*;
    funcs.par_iter_mut().for_each(insert_fn);
    // count builds, TSN_V2_ASSUME_LOCS=<file>: where each point is (key, category, what makes the value, function, source)
    if mode() == M::Count
        && let Ok(p) = std::env::var("TSN_V2_ASSUME_LOCS")
        && !p.is_empty()
    {
        let mut t = String::new();
        for f in funcs.iter() {
            t.push_str(&locs_of(f));
        }
        let _ = std::fs::write(p, t);
    }
}

fn locs_of(f: &mir::Func) -> String {
    if f.is_init || f.gk != super::hir::GenKind::None {
        return String::new();
    }
    let fid = f.id.0;
    let at = |src: u32| {
        if src == u32::MAX {
            return "-".to_string();
        }
        f.locs.iter().filter(|l| l.off <= src).max_by_key(|l| l.off).map(|l| format!("{}:{}:{}", l.url.rsplit('/').next().unwrap_or(""), l.line, l.col)).unwrap_or_else(|| "-".into())
    };
    let mut o = String::new();
    let mut what: FxHashMap<ValId, (String, u32)> = FxHashMap::default();
    for b in &f.blocks {
        for p in &b.params {
            what.insert(*p, ("phi".into(), u32::MAX));
        }
        for i in &b.insts {
            let d = match &i.op {
                Op::GetProp(_, k) => format!("read .{k}"),
                Op::GetElem(..) => "read [i]".into(),
                Op::LoadModVar(_) => "read modvar".into(),
                Op::Global(g) => format!("read global {g}"),
                Op::Class(mir::ClassOp::PrivGet(_), _) => "read #priv".into(),
                Op::Param(n) => format!("param {n}"),
                Op::This => "this".into(),
                Op::Call(..) => "call".into(),
                Op::CallMethod(_, k, ..) => format!("call .{k}()"),
                Op::CallMethodElem(..) => "call [k]()".into(),
                Op::CallDirect(d, _) => format!("call direct {:x}", d.0),
                Op::Native(n, ..) => format!("call native {n:?}"),
                Op::Prim(..) => "call prim".into(),
                Op::TypeChk(x, c) if c.kind == Kind::Assume => {
                    let (w, s) = what.get(x).cloned().unwrap_or_else(|| ("?".into(), i.src));
                    o.push_str(&format!("{}\t{}\t{}\t{}\n", c.at, w, f.name, at(if s == u32::MAX { i.src } else { s })));
                    continue;
                }
                _ => continue,
            };
            what.insert(i.dst, (d, i.src));
        }
    }
    if this_entry_fn(f) {
        o.push_str(&format!("{fid:016x}:this\tthis (method)\t{}\t-\n", f.name));
    }
    o
}

fn insert_fn(f: &mut mir::Func) {
    if f.is_init || f.gk != super::hir::GenKind::None {
        return;
    }
    let fid = f.id.0;
    let succ: Vec<Vec<u32>> = f.blocks.iter().map(|b| mir::edges(b).into_iter().map(|(t, _)| t).collect()).collect();
    let in_loop = super::predict::on_cycle(&succ);
    let mut repl: FxHashMap<ValId, ValId> = FxHashMap::default();
    let mut points: Vec<ValId> = Vec::new();
    let nb = f.blocks.len();
    for bi in 0..nb {
        let old = std::mem::take(&mut f.blocks[bi].insts);
        let mut out: Vec<Inst> = Vec::with_capacity(old.len() * 2);
        // block parameters (not the entry, not a handler / resume block)
        let special = old.first().is_some_and(|i| matches!(i.op, Op::CatchValue | Op::ResumeKind | Op::ResumeVal));
        if bi != 0 && !special {
            for p in f.blocks[bi].params.clone() {
                if f.tys[p as usize] != MTy::V {
                    continue;
                }
                let key = format!("{fid:016x}:{p}");
                if let Some((d, tf)) = asm_of(&key, "phi") {
                    let v = f.tys.len() as ValId;
                    f.tys.push(MTy::V);
                    out.push(Inst { dst: v, op: Op::TypeChk(p, Box::new(TChk { tf, exp: pos(in_loop[bi], false), ..point(key, d, u32::MAX) })), hint: super::hir::HTy::Other, exc: Exc::None, src: u32::MAX });
                    repl.insert(p, v);
                    points.push(v);
                }
            }
        }
        for mut i in old {
            // a method call: the method it calls is a point (the call becomes [[Call]] of the point's value)
            if let Op::CallMethod(o, k, args, load) = &i.op {
                let key = format!("{fid:016x}:{}m", i.dst);
                let split = match mode() {
                    M::Count => true,
                    _ => split_on() && table().get(&key).is_some_and(|d| matches!(parse(d), Some(Asm::Fn(_)))),
                };
                if split && let Some((d, tf)) = asm_of(&key, "method") {
                    let (o, args) = (*o, args.clone());
                    let m = match load {
                        Some(l) => *l,
                        None => {
                            let l = f.tys.len() as ValId;
                            f.tys.push(MTy::V);
                            out.push(Inst { dst: l, op: Op::LoadMethod(o, k.clone()), hint: super::hir::HTy::Other, exc: i.exc.clone(), src: i.src });
                            l
                        }
                    };
                    let v = f.tys.len() as ValId;
                    f.tys.push(MTy::V);
                    out.push(Inst { dst: v, op: Op::TypeChk(m, Box::new(TChk { tf, exp: pos(in_loop[bi], false), ..point(key, d, i.src) })), hint: super::hir::HTy::Other, exc: Exc::None, src: i.src });
                    points.push(v);
                    i.op = Op::Call(v, o, args);
                }
            }
            // (`this` of a class method or constructor: its entry contract covers it, predict_contract.rs reads `Op::This` uses)
            let cat = if f.tys[i.dst as usize] == MTy::V { producer(&i.op) } else { None };
            let cat = cat.filter(|&c| c != "this" || matches!(f.kind, super::hir::FnKind::Normal | super::hir::FnKind::Arrow));
            let (dst, src) = (i.dst, i.src);
            out.push(i);
            if let Some(cat) = cat {
                let key = format!("{fid:016x}:{dst}");
                if let Some((d, tf)) = asm_of(&key, cat) {
                    let v = f.tys.len() as ValId;
                    f.tys.push(MTy::V);
                    out.push(Inst { dst: v, op: Op::TypeChk(dst, Box::new(TChk { tf, exp: pos(in_loop[bi], matches!(cat, "param" | "this")), ..point(key, d, src) })), hint: super::hir::HTy::Other, exc: Exc::None, src });
                    repl.insert(dst, v);
                    points.push(v);
                }
            }
        }
        f.blocks[bi].insts = out;
    }
    if repl.is_empty() {
        return;
    }
    // every use reads the point (the points themselves read the original)
    let r = |v: ValId| repl.get(&v).copied().unwrap_or(v);
    for b in f.blocks.iter_mut() {
        for i in b.insts.iter_mut() {
            if let Op::TypeChk(x, c) = &i.op
                && c.kind == Kind::Assume
                && points.contains(&i.dst)
            {
                let _ = x;
                continue;
            }
            // (a method call's own load stays the load)
            let keep = if let Op::CallMethod(_, _, _, Some(l)) | Op::CallMethodElem(_, _, _, Some(l)) = &i.op { Some(*l) } else { None };
            i.op = super::inline::map_op(&i.op, &|v| if Some(v) == keep { v } else { r(v) });
            if let Exc::To(_, a) = &mut i.exc {
                a.iter_mut().for_each(|x| *x = r(*x));
            }
        }
        b.term = match &b.term {
            Term::Jump(t, a) => Term::Jump(*t, a.iter().map(|&x| r(x)).collect()),
            Term::Branch(c, t, ta, e, ea) => Term::Branch(r(*c), *t, ta.iter().map(|&x| r(x)).collect(), *e, ea.iter().map(|&x| r(x)).collect()),
            Term::Return(v) => Term::Return(r(*v)),
            Term::Throw(v, e, o) => Term::Throw(
                r(*v),
                match e {
                    Exc::To(h, a) => Exc::To(*h, a.iter().map(|&x| r(x)).collect()),
                    e => e.clone(),
                },
                *o,
            ),
            Term::Yield { val, resume } => Term::Yield { val: r(*val), resume: *resume },
            Term::Await { val, resume } => Term::Await { val: r(*val), resume: *resume },
            Term::Unreachable => Term::Unreachable,
        };
    }
}

/// Remove the points the solve proved (IPred::TyProven): their value replaces them.
pub fn drop_proven(funcs: &mut [mir::Func], preds: &super::predict::Predictions) -> bool {
    use super::predict::IPred;
    let mut any = false;
    for f in funcs.iter_mut() {
        let Some(p) = preds.funcs.get(&f.id) else { continue };
        let mut repl = FxHashMap::default();
        for b in &mut f.blocks {
            b.insts.retain(|i| match &i.op {
                Op::TypeChk(x, c) if c.kind == Kind::Assume && matches!(p.insts.get(&i.dst), Some(IPred::TyProven)) => {
                    repl.insert(i.dst, *x);
                    false
                }
                _ => true,
            });
        }
        if !repl.is_empty() {
            any = true;
            super::inline::replace_uses(f, &repl);
        }
    }
    any
}

/// LIR: the hidden-class facts of a function's values (assume builds)
pub fn hc_facts(f: &mir::Func) -> FxHashMap<ValId, std::rc::Rc<Hc>> {
    let mut m = FxHashMap::default();
    if mode() != M::On {
        return m;
    }
    for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
        if let Op::TypeChk(_, c) = &i.op
            && c.kind == Kind::Assume
            && let Some(Asm::Hc(h)) = parse(&c.desc)
        {
            m.insert(i.dst, std::rc::Rc::new(h));
        }
    }
    if let Some(h) = this_fact(f) {
        let h = std::rc::Rc::new(h);
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if matches!(i.op, Op::This) {
                m.insert(i.dst, h.clone());
            }
        }
    }
    m
}

/// `this` of a method / constructor / getter (no MIR point: its contract reads the `Op::This` uses, predict_contract.rs): one
/// point at the entry, in LIR (key `<fid>:this`)
fn this_entry_fn(f: &mir::Func) -> bool {
    !f.is_init && f.gk == super::hir::GenKind::None && f.kind == super::hir::FnKind::Method && f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| matches!(i.op, Op::This))
}
fn this_fact(f: &mir::Func) -> Option<Hc> {
    if mode() != M::On || !this_entry_fn(f) || !kind_on("hc", KINDS) || !kind_on("this", CATS) {
        return None;
    }
    let Asm::Hc(h) = parse(table().get(&format!("{:016x}:this", f.id.0))?)? else { return None };
    // (a store of a key the class does not have reshapes `this`: no fact)
    let this: Vec<ValId> = f.blocks.iter().flat_map(|b| b.insts.iter()).filter(|i| matches!(i.op, Op::This)).map(|i| i.dst).collect();
    let adds = f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| matches!(&i.op, Op::SetProp(o, k, _) if this.contains(o) && !h.keys.iter().any(|(x, _)| x.as_deref() == Some(k.as_str()))));
    (!adds).then_some(h)
}

/// LIR, at the start of the entry block: the `this` point of a method (count builds: count it; assume builds: check the hidden
/// class once, every `this` of the body then has the fact)
pub(super) fn this_entry(s: &mut super::lir::Sp) {
    use super::lir::{LOp, LTy};
    use super::lir_opt::OOp;
    let key = format!("{:016x}:this", s.m.id.0);
    let desc = match mode() {
        M::Count if this_entry_fn(s.m) => "c".to_string(),
        M::On if this_fact(s.m).is_some() => table()[&key].clone(),
        _ => return,
    };
    let Some(text) = check_text(&TChk { exp: "E".into(), ..point(key, desc, u32::MAX) }, LTy::V) else { return };
    let t = s.push(LTy::V, LOp::This);
    s.push(LTy::V, LOp::Opt(OOp::Raw(text, vec![t], true)));
}

fn cstr(s: &str) -> String {
    let t: String = s.chars().map(|c| if c.is_ascii_graphic() && c != '"' && c != '\\' && c != '?' { c } else { '_' }).collect();
    format!("\"{t}\"")
}

/// LIR: the C text of a point (`$0` the value, boxed) and its result type; None: pass the value through.
pub fn check_text(c: &TChk, t: super::lir::LTy) -> Option<String> {
    use super::lir::LTy;
    use super::predict::{P_BIG, P_BOOL, P_NULL, P_NUM, P_STR, P_UNDEF};
    let key = cstr(&c.at);
    let kn = match parse(&c.desc)? {
        Asm::Prim(_, false) => 0,
        Asm::Prim(_, true) => 1,
        Asm::Fn(_) => 2,
        _ => 3,
    };
    let pn = match c.exp.as_str() {
        "E" => 0,
        "L" => 1,
        _ => 2,
    };
    let cnt = format!("/*asm:{kn}:{pn}*/ TSN2_ASM_CNT({}); ", kn * 3 + pn);
    let conv = match t {
        LTy::F64 => "tsn2_d(a_)",
        LTy::Bool => "a_ == TSN2_TRUE",
        LTy::I32 => "(int32_t)tsn2_d(a_)",
        LTy::I64 => "(int64_t)tsn2_d(a_)",
        LTy::V | LTy::Cell => "a_",
    };
    if trust() && !matches!(parse(&c.desc)?, Asm::Count) {
        return Some(format!("({{ TsnV a_ = $0; {conv}; }})"));
    }
    Some(match parse(&c.desc)? {
        Asm::Count => {
            const ASM_SEC: &str = if cfg!(target_os = "macos") { "__DATA,tsn2_asm" } else { "tsn2_asm" };
            format!("({{ static TsnAsmP2 p_ __attribute__((section(\"{ASM_SEC}\"), used, aligned(8))) = {{ {key} }}; TsnV a_ = $0; tsn2_asm_note(&p_, a_); {conv}; }})")
        }
        Asm::Prim(tf, int) => {
            let mut alt = Vec::new();
            for (b, x) in [(P_NUM, if int { "(tsn2_isnum(a_) && tsn2_asm_isi32(tsn2_d(a_)))" } else { "tsn2_isnum(a_)" }), (P_STR, "tsn2_isstr(a_)"), (P_BOOL, "(a_ == TSN2_TRUE || a_ == TSN2_FALSE)"), (P_BIG, "tsn2_isbig(a_)"), (P_UNDEF, "a_ == TSN2_UNDEF"), (P_NULL, "a_ == TSN2_NULL")] {
                if tf & b != 0 {
                    alt.push(x);
                }
            }
            format!("({{ TsnV a_ = $0; {cnt}if (__builtin_expect(!({}), 0)) tsn2_asm_fail({key}); {conv}; }})", alt.join(" || "))
        }
        Asm::Fn(d) => format!("({{ TsnV a_ = $0; {cnt}if (__builtin_expect(!tsn2_isfn(a_) || ((TsnFn2 *)tsn2_o(a_))->code != (TsnCode2)e_{d:016x}, 0)) tsn2_asm_fail({key}); {conv}; }})"),
        Asm::Hc(h) => format!("({{ TsnV a_ = $0; {cnt}if (__builtin_expect(!tsn2_isobj(a_) || tsn2_o(a_)->hc != tsn2_asm_hc[{}], 0)) tsn2_asm_hcmiss(a_, {}, {key}); {conv}; }})", h.id, h.id),
    })
}

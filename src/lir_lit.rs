//! Constant literal trees (design §10.1 rule 2): an object / array literal whose values are all constants or literals of
//! the same kind (`{ a: 1, b: ["x", { c: null }] }`, a JSON module) is data. Instead of code that stores every value, the
//! unit has a read-only table of the values and one call that builds the objects from it (rt/tsn2_littree.h). The
//! objects are the ones the code would have made: the same hidden classes (the predicted shape's, else the literal's),
//! the same array storage, new ones at each evaluation.
//!
//! A nested literal joins its parent's tree when the parent is its only use and both are in one block (so it is evaluated
//! exactly as often). Allocation order inside a tree is not observable: nothing else runs in between.
//! Only trees of some size: in a module init (run once) from INIT_MIN values on, elsewhere (where the inline allocation of
//! NewLit may be hot) from FN_MIN on.
use super::lir::{LOp, LTy, Sp};
use super::mir::{self, Const, Exc, Op, Term, ValId};
use super::predict::{FuncPred, IPred, Shape};
use rustc_hash::{FxHashMap, FxHashSet};
use std::fmt::Write;

const INIT_MIN: usize = 8;
const FN_MIN: usize = 64;

#[derive(Clone, Debug)]
pub enum LitVal {
    Num(f64),
    Str(String),
    Bool(bool),
    Undef,
    Null,
    /// the tree's node i (an earlier one)
    Node(u32),
}

#[derive(Clone, Debug)]
pub enum LitKind {
    /// an object of the shape's class, one value per key of the shape
    Obj(Shape),
    /// any other object literal (repeated keys, none, over 32): tsn2_new_obj with these keys
    Gen(Vec<String>),
    Arr,
    /// an array in double storage (IPred::NewArrF64)
    ArrF64,
}

#[derive(Clone, Debug)]
pub struct Node {
    kind: LitKind,
    vals: Vec<LitVal>,
}

/// The nodes of one literal, inner ones first; the last is the literal.
#[derive(Clone, Debug)]
pub struct Tree {
    nodes: Vec<Node>,
}

/// What specialization does with a function's literals.
#[derive(Default)]
pub struct Plan {
    roots: FxHashMap<ValId, Tree>,
    /// values only trees use (inner literals, constants): nothing is emitted for them
    skip: FxHashSet<ValId>,
}

impl Plan {
    /// a literal this plan builds (a tree's root) or emits nothing for (part of a tree)
    pub fn takes(&self, v: ValId) -> bool {
        self.roots.contains_key(&v) || self.skip.contains(&v)
    }
}

fn constant(c: &Const) -> Option<LitVal> {
    Some(match c {
        Const::Num(x) => LitVal::Num(*x),
        Const::Str(s) => LitVal::Str(s.clone()),
        Const::Bool(b) => LitVal::Bool(*b),
        Const::Undef => LitVal::Undef,
        Const::Null => LitVal::Null,
        Const::BigInt(_) => return None,
    })
}

pub fn plan(m: &mir::Func, pred: &FuncPred) -> Plan {
    let mut p = Plan::default();
    if !m.blocks.iter().flat_map(|b| &b.insts).any(|i| matches!(i.op, Op::NewObj(..) | Op::NewArr(_))) {
        return p;
    }
    let mut uses: FxHashMap<ValId, u32> = FxHashMap::default();
    let mut count = |xs: &[ValId]| xs.iter().for_each(|x| *uses.entry(*x).or_default() += 1);
    let mut consts: FxHashMap<ValId, LitVal> = FxHashMap::default();
    for b in &m.blocks {
        for i in &b.insts {
            count(&super::predict::operands(&i.op));
            if let Exc::To(_, args) = &i.exc {
                count(args);
            }
            match &i.op {
                Op::Const(c) => {
                    if let Some(v) = constant(c) {
                        consts.insert(i.dst, v);
                    }
                }
                // `-1` (its operand, a constant, is defined before it in the same block)
                Op::Unary(super::hir::UnOp::Neg, x) => {
                    if let Some(LitVal::Num(n)) = consts.get(x) {
                        let n = -n;
                        consts.insert(i.dst, LitVal::Num(n));
                    }
                }
                _ => {}
            }
        }
        match &b.term {
            Term::Jump(_, a) => count(a),
            Term::Branch(c, _, ta, _, fa) => {
                count(&[*c]);
                count(ta);
                count(fa);
            }
            Term::Return(v) | Term::Yield { val: v, .. } | Term::Await { val: v, .. } => count(&[*v]),
            Term::Throw(v, e, _) => {
                count(&[*v]);
                if let Exc::To(_, args) = e {
                    count(args);
                }
            }
            Term::Unreachable => {}
        }
    }
    let min = if m.is_init && m.gk == super::hir::GenKind::None { INIT_MIN } else { FN_MIN };
    for b in &m.blocks {
        // the block's constant literals so far: value → (kind, operands, number of values in its tree)
        let mut lits: FxHashMap<ValId, (LitKind, Vec<ValId>, usize)> = FxHashMap::default();
        let mut order: Vec<ValId> = Vec::new();
        let mut inner: FxHashSet<ValId> = FxHashSet::default();
        for i in &b.insts {
            let (kind, ops): (LitKind, Vec<ValId>) = match (&i.op, pred.insts.get(&i.dst)) {
                (Op::NewObj(keys, vals), None) => (obj_kind(keys), vals.clone()),
                (Op::NewObj(keys, vals), Some(IPred::NewLit(sh))) if sh.keys.len() == keys.len() && keys.len() == sh.cap as usize && distinct(keys) => {
                    // the values in slot order
                    let Some(vs) = sh.keys.iter().map(|k| keys.iter().position(|x| x == k).map(|j| vals[j])).collect::<Option<Vec<_>>>() else { continue };
                    (LitKind::Obj(sh.clone()), vs)
                }
                (Op::NewArr(xs), None) => (LitKind::Arr, xs.clone()),
                (Op::NewArr(xs), Some(IPred::NewArrF64)) if xs.iter().all(|x| matches!(consts.get(x), Some(LitVal::Num(_)))) => (LitKind::ArrF64, xs.clone()),
                _ => continue,
            };
            if !matches!(i.exc, Exc::None) || ops.len() > 0xFFFF {
                continue;
            }
            let mut n = 0;
            let ok = ops.iter().all(|x| {
                n += 1;
                consts.contains_key(x)
                    || match lits.get(x) {
                        Some((_, _, k)) if uses.get(x) == Some(&1) => {
                            n += k;
                            true
                        }
                        _ => false,
                    }
            });
            if !ok {
                continue;
            }
            inner.extend(ops.iter().filter(|x| lits.contains_key(x)));
            lits.insert(i.dst, (kind, ops, n));
            order.push(i.dst);
        }
        for r in order {
            if inner.contains(&r) || lits[&r].2 < min {
                continue;
            }
            let mut t = Tree { nodes: Vec::new() };
            node(r, &lits, &consts, &mut t, &mut p.skip, &mut uses);
            p.roots.insert(r, t);
        }
    }
    p
}

/// the tree of literal `v` appended to `t` (inner literals first); `uses` counts down what is left of the constants' uses
fn node(v: ValId, lits: &FxHashMap<ValId, (LitKind, Vec<ValId>, usize)>, consts: &FxHashMap<ValId, LitVal>, t: &mut Tree, skip: &mut FxHashSet<ValId>, uses: &mut FxHashMap<ValId, u32>) -> u32 {
    let (kind, ops, _) = &lits[&v];
    let mut vals = Vec::with_capacity(ops.len());
    for x in ops {
        if let Some(n) = uses.get_mut(x) {
            *n -= 1;
            if *n == 0 {
                skip.insert(*x);
            }
        }
        vals.push(match consts.get(x) {
            Some(c) => c.clone(),
            None => LitVal::Node(node(*x, lits, consts, t, skip, uses)),
        });
    }
    t.nodes.push(Node { kind: kind.clone(), vals });
    (t.nodes.len() - 1) as u32
}

fn distinct(keys: &[String]) -> bool {
    let mut seen = FxHashSet::default();
    keys.iter().all(|k| seen.insert(k.as_str()))
}

/// an object literal without a predicted shape: tsn2_new_obj gives it the class of its keys with as many inline slots
fn obj_kind(keys: &[String]) -> LitKind {
    if (1..=32).contains(&keys.len()) && distinct(keys) {
        LitKind::Obj(Shape { cap: keys.len() as u32, keys: keys.to_vec() })
    } else {
        LitKind::Gen(keys.to_vec())
    }
}

/// Specialization of instruction `i`: true when it is part of a literal tree (done here).
pub(crate) fn lower(s: &mut Sp, i: &mir::Inst) -> bool {
    if s.opt.lits.skip.contains(&i.dst) {
        return true;
    }
    let Some(t) = s.opt.lits.roots.remove(&i.dst) else { return false };
    for n in &t.nodes {
        match &n.kind {
            LitKind::Obj(sh) => super::lir_opt::use_shape(s, sh),
            LitKind::Gen(keys) => keys.iter().for_each(|k| {
                s.strs.intern(k);
            }),
            _ => {}
        }
        for v in &n.vals {
            if let LitVal::Str(x) = v {
                s.strs.intern(x);
            }
        }
    }
    let l = s.push(LTy::V, LOp::Opt(super::lir_opt::OOp::LitTree(Box::new(t))));
    super::lir_opt::set(s, i.dst, l);
    true
}

/// The C expression building `t`. `sname`: a string constant's value macro `s_<hash>` (its object is `ks_<hash>`).
/// A tree as tsn2_lit_tree's tables (rt/tsn2_littree.h), for src/emit_forge.rs: per node (kind, count), the values
/// (strings and nodes by index), the strings, the shapes (kind < 0xFFFD indexes these), the key lists of TSN2_LIT_GEN nodes.
pub struct Parts<'a> {
    pub nodes: Vec<(u16, u16)>,
    pub vals: Vec<PartVal>,
    pub strs: Vec<&'a str>,
    pub shapes: Vec<&'a Shape>,
    pub gens: Vec<&'a [String]>,
}
pub enum PartVal {
    Num(u64),
    Str(u32),
    Node(u32),
    Bool(bool),
    Undef,
    Null,
}
pub fn parts(t: &Tree) -> Parts<'_> {
    let mut p = Parts { nodes: vec![], vals: vec![], strs: vec![], shapes: vec![], gens: vec![] };
    for n in &t.nodes {
        let k = match &n.kind {
            LitKind::Obj(sh) => p.shapes.iter().position(|x| x.cname() == sh.cname()).unwrap_or_else(|| {
                p.shapes.push(sh);
                p.shapes.len() - 1
            }) as u16,
            LitKind::Gen(keys) => {
                p.gens.push(keys);
                0xFFFD
            }
            LitKind::Arr => 0xFFFF,
            LitKind::ArrF64 => 0xFFFE,
        };
        p.nodes.push((k, n.vals.len() as u16));
        for v in &n.vals {
            p.vals.push(match v {
                LitVal::Num(x) => PartVal::Num(if x.is_nan() { 0x7FF8000000000000u64 } else { x.to_bits() }),
                LitVal::Str(x) => PartVal::Str(p.strs.iter().position(|s| *s == x).unwrap_or_else(|| {
                    p.strs.push(x);
                    p.strs.len() - 1
                }) as u32),
                LitVal::Bool(b) => PartVal::Bool(*b),
                LitVal::Undef => PartVal::Undef,
                LitVal::Null => PartVal::Null,
                LitVal::Node(j) => PartVal::Node(*j),
            });
        }
    }
    p
}

pub fn emit(t: &Tree, sname: &dyn Fn(&str) -> String) -> String {
    let ks = |x: &str| format!("ks{}", &sname(x)[1..]);
    let (mut vals, mut nodes) = (String::new(), String::new());
    let mut shapes: Vec<String> = Vec::new();
    let mut gens: Vec<(String, usize)> = Vec::new();
    let mut strs: Vec<String> = Vec::new();
    for n in &t.nodes {
        let k = match &n.kind {
            LitKind::Obj(sh) => {
                let c = sh.cname();
                shapes.iter().position(|x| *x == c).unwrap_or_else(|| {
                    shapes.push(c);
                    shapes.len() - 1
                })
            }
            LitKind::Gen(keys) => {
                let kl: Vec<String> = keys.iter().map(|k| format!("(TsnStr2 *)&{}", ks(k))).collect();
                gens.push((kl.join(", "), keys.len()));
                0xFFFD
            }
            LitKind::Arr => 0xFFFF,
            LitKind::ArrF64 => 0xFFFE,
        };
        let _ = write!(nodes, "{{{k}, {}}}, ", n.vals.len());
        for v in &n.vals {
            let e = match v {
                LitVal::Num(x) => format!("0x{:x}ull", if x.is_nan() { 0x7FF8000000000000u64 } else { x.to_bits() }),
                LitVal::Str(x) => {
                    let sym = ks(x);
                    let idx = strs.iter().position(|s| *s == sym).unwrap_or_else(|| {
                        strs.push(sym);
                        strs.len() - 1
                    });
                    format!("TSN2_LIT_STR({idx})")
                }
                LitVal::Bool(b) => (if *b { "TSN2_TRUE" } else { "TSN2_FALSE" }).into(),
                LitVal::Undef => "TSN2_UNDEF".into(),
                LitVal::Null => "TSN2_NULL".into(),
                LitVal::Node(j) => format!("TSN2_LIT_NODE({j})"),
            };
            let _ = write!(vals, "{e}, ");
        }
    }
    let mut o = String::from("({ ");
    let _ = write!(o, "static const TsnV lv_[] = {{ {vals}0 }}; static const TsnLitNode2 ln_[] = {{ {nodes}}}; ");
    if !strs.is_empty() {
        let sl: Vec<String> = strs.iter().map(|s| format!("(TsnStr2 *)&{s}")).collect();
        let _ = write!(o, "static TsnStr2 *const ls_[] = {{ {} }}; ", sl.join(", "));
    }
    for (i, (kl, n)) in gens.iter().enumerate() {
        let _ = write!(o, "static TsnStr2 *const lk{i}_[] = {{ {kl}{}0 }}; ", if *n > 0 { ", " } else { "" });
    }
    if !gens.is_empty() {
        let g: Vec<String> = (0..gens.len()).map(|i| format!("lk{i}_")).collect();
        let _ = write!(o, "static TsnStr2 *const *const lg_[] = {{ {} }}; ", g.join(", "));
    }
    let ls = if strs.is_empty() { "NULL" } else { "ls_" };
    let hc = if shapes.is_empty() { "NULL".to_string() } else { format!("(TsnHC2 *const[]){{{}}}", shapes.join(", ")) };
    let _ = write!(o, "tsn2_lit_tree({}, ln_, lv_, {ls}, {hc}, {}); }})", t.nodes.len(), if gens.is_empty() { "NULL" } else { "lg_" });
    o
}

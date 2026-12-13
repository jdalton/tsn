//! BigInt operations the checker types (TSN_V2_OPT=big; rt/tsn2_big.h "operations the checker types as BigInt").
//!
//! `FuncPred::big` names the arithmetic and comparison instructions whose operands are BigInts by their TypeScript types
//! (or by the solve). LIR calls the BigInt operators for them: two BigInts go straight to the operator, anything else takes
//! the generic one — the type is a hint, never a proof.
//!
//! Temporaries: an arithmetic result that exactly one instruction reads, and that instruction is such an operation or a
//! comparison (`(a * b) % p`, `a + b * c`, `x - y < 0n`), never needs a heap block: nothing else can hold it. It is built
//! in a buffer of the C frame (`TSN2_BIGT_DECL(bt<n>)`, one per defining instruction). The reader either makes a new value
//! or, where its result may be the operand itself (`t % m` with |t| < |m|, `t + 0n`), moves it to the heap
//! (`tsn2_big_<op>_u<mask>`). Not in generators / async functions (their frames leave the C stack).
//! The buffer always holds the value its C variable names: both are written by the one defining statement.
use super::hir::BinOp;
use super::mir::{self, Op, Term, ValId};
use super::predict::FuncPred;
use rustc_hash::{FxHashMap, FxHashSet};

#[derive(Default)]
pub struct Plan {
    /// arithmetic instructions whose result is built in a frame buffer
    pub temp: FxHashSet<ValId>,
    /// arithmetic instruction → its operands that are temporaries (bit 0: the first, bit 1: the second)
    pub unt: FxHashMap<ValId, u8>,
}

pub fn arith(op: BinOp) -> bool {
    use BinOp::*;
    matches!(op, Add | Sub | Mul | Div | Mod | BitAnd | BitOr | BitXor | Shl | Shr)
}

pub fn cmp(op: BinOp) -> bool {
    use BinOp::*;
    matches!(op, Lt | Le | Gt | Ge | StrictEq | StrictNe | LooseEq | LooseNe)
}

pub fn plan(m: &mir::Func, pred: &FuncPred) -> Plan {
    let mut p = Plan::default();
    if pred.big.is_empty() || m.gk != super::hir::GenKind::None {
        return p;
    }
    // how many times each value is read, and by which instruction (block arguments, terminators and exception edges count)
    let n = m.tys.len();
    let mut cnt = vec![0u32; n];
    let mut user: Vec<Option<&mir::Inst>> = vec![None; n];
    for b in &m.blocks {
        for i in &b.insts {
            for x in super::predict::operands(&i.op) {
                cnt[x as usize] += 1;
                user[x as usize] = Some(i);
            }
            if let mir::Exc::To(_, args) = &i.exc {
                args.iter().for_each(|&x| cnt[x as usize] += 2);
            }
        }
        let mut t = |x: ValId| cnt[x as usize] += 2;
        match &b.term {
            Term::Jump(_, a) => a.iter().for_each(|&x| t(x)),
            Term::Branch(c, _, a, _, e) => {
                t(*c);
                a.iter().chain(e).for_each(|&x| t(x));
            }
            Term::Return(v) => t(*v),
            Term::Throw(v, e, _) => {
                t(*v);
                if let mir::Exc::To(_, args) = e {
                    args.iter().for_each(|&x| t(x));
                }
            }
            Term::Yield { val, .. } | Term::Await { val, .. } => t(*val),
            Term::Unreachable => {}
        }
    }
    for i in m.blocks.iter().flat_map(|b| b.insts.iter()) {
        let Op::Bin(op, ..) = &i.op else { continue };
        if !arith(*op) || !pred.big.contains(&i.dst) || cnt[i.dst as usize] != 1 {
            continue;
        }
        let Some(u) = user[i.dst as usize] else { continue };
        let Op::Bin(uop, a, b) = &u.op else { continue };
        if cmp(*uop) {
            p.temp.insert(i.dst);
        } else if arith(*uop) && pred.big.contains(&u.dst) {
            p.temp.insert(i.dst);
            *p.unt.entry(u.dst).or_default() |= if *a == i.dst { 1 } else { 0 } | if *b == i.dst { 2 } else { 0 };
        }
    }
    p
}

/// the runtime function of an operation: `tsn2_big_<op>[_u<mask>]`, `tsn2_bigt_<op>` (result in a frame buffer: the
/// emitter adds the buffer), `tsn2_bigc_<cmp>`
pub fn name(op: BinOp, temp: bool, unt: u8) -> &'static str {
    use BinOp::*;
    static NAMES: std::sync::OnceLock<Vec<&'static str>> = std::sync::OnceLock::new();
    const OPS: [&str; 10] = ["add", "sub", "mul", "div", "mod", "and", "or", "xor", "shl", "shr"];
    let names = NAMES.get_or_init(|| {
        let mut v: Vec<&'static str> = Vec::new();
        for o in OPS {
            for u in ["", "_u1", "_u2", "_u3"] {
                v.push(Box::leak(format!("tsn2_big_{o}{u}").into_boxed_str()));
            }
            v.push(Box::leak(format!("tsn2_bigt_{o}").into_boxed_str()));
        }
        v
    });
    let k = match op {
        Add => 0,
        Sub => 1,
        Mul => 2,
        Div => 3,
        Mod => 4,
        BitAnd => 5,
        BitOr => 6,
        BitXor => 7,
        Shl => 8,
        Shr => 9,
        Lt => return "tsn2_bigc_lt",
        Gt => return "tsn2_bigc_gt",
        Le => return "tsn2_bigc_le",
        Ge => return "tsn2_bigc_ge",
        StrictEq => return "tsn2_bigc_seq",
        StrictNe => return "tsn2_bigc_sne",
        LooseEq => return "tsn2_bigc_eq",
        LooseNe => return "tsn2_bigc_ne",
        _ => unreachable!(),
    };
    // (a temporary result whose operand is a temporary may stay in that operand's buffer: no move)
    names[k * 5 + if temp { 4 } else { unt as usize }]
}

/// is `n` a runtime function that takes a frame buffer?
pub fn takes_buf(n: &str) -> bool {
    n.starts_with("tsn2_bigt_")
}

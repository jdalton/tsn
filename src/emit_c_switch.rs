//! A chain of tests of one number against integer constants (`switch`, `if (x === 1) … else if (x === 2) …`; also on a value kept
//! as an integer, whose tests are IntCmp of its widening: htmlparser2's `switch (this.state)`) as one C switch,
//! which gcc turns into a jump table. Only blocks that do nothing but test the next constant are skipped, and only when
//! nothing else reads what they compute.
use super::super::lir_opt::OOp;
use super::*;
use rustc_hash::FxHashMap;

/// fewer tests than this stay a chain (3 when all cases are small integers 0..63 sharing one target -> 64-bit bitmask)
const MIN: usize = 4;
const MIN_MASK: usize = 3;

pub struct Switches {
    /// block → the value tested, the cases (constant, target, arguments), the block after the last test and its arguments
    at: FxHashMap<u32, (LVal, Vec<(i64, u32, Vec<LVal>)>, u32, Vec<LVal>)>,
}

impl Switches {
    pub fn new(f: &LFunc) -> Switches {
        let mut at = FxHashMap::default();
        if f.blocks.len() < MIN {
            return Switches { at };
        }
        let mut konst: FxHashMap<LVal, f64> = FxHashMap::default();
        for i in f.blocks.iter().flat_map(|b| &b.insts) {
            if let LOp::ConstF64(x) = i.op {
                konst.insert(i.dst, x);
            }
        }
        let int = |v: LVal| konst.get(&v).filter(|x| x.fract() == 0.0 && x.abs() < 1e9).map(|x| *x as i64);
        // an integer comparison (lir_opt.rs IntCmp: both sides widened to I64) of an I32 / I64 value with a constant: the
        // constant through its conversion, the value through its widening (each test of a chain widens it again)
        let conv = |bl: &super::super::lir::LBlock, v: LVal| -> Option<LVal> {
            match &bl.insts.iter().find(|i| i.dst == v)?.op {
                LOp::Opt(OOp::Conv(LTy::I32 | LTy::I64, LTy::I64, x)) => Some(*x),
                LOp::Opt(OOp::Conv(LTy::F64, LTy::I64, x)) if int(*x).is_some() => Some(*x),
                _ => None,
            }
        };
        // the test a block ends with: (value, constant), taken when equal
        let test = |b: u32| -> Option<(LVal, i64)> {
            let bl = &f.blocks[b as usize];
            let LTerm::Branch(c, ..) = &bl.term else { return None };
            match &bl.insts.iter().find(|i| i.dst == *c)?.op {
                LOp::Opt(OOp::StrictEqNum(true, v, x)) => Some((*v, int(*x)?)),
                LOp::F64Cmp(BinOp::StrictEq, a, b) => match (int(*a), int(*b)) {
                    (None, Some(k)) => Some((*a, k)),
                    (Some(k), None) => Some((*b, k)),
                    _ => None,
                },
                LOp::Opt(OOp::IntCmp(BinOp::StrictEq | BinOp::LooseEq, a, b)) => {
                    let (x, y) = (conv(bl, *a).unwrap_or(*a), conv(bl, *b)?);
                    let k = int(y)?;
                    matches!(f.tys[x as usize], LTy::I32 | LTy::I64).then_some((x, k))
                }
                _ => None,
            }
        };
        let tests: Vec<Option<(LVal, i64)>> = (0..f.blocks.len() as u32).map(test).collect();
        if tests.iter().flatten().count() < MIN_MASK {
            return Switches { at };
        }
        // uses of each value by reachable blocks (ignoring dead trampoline blocks left by jump threading)
        let mut reach = vec![false; f.blocks.len()];
        let mut stk = vec![0u32];
        reach[0] = true;
        while let Some(bi) = stk.pop() {
            for (s, _) in exc::succs(&f.blocks[bi as usize]) {
                if !reach[s as usize] {
                    reach[s as usize] = true;
                    stk.push(s);
                }
            }
        }
        let mut used_by: FxHashMap<LVal, Vec<u32>> = FxHashMap::default();
        for (bi, b) in f.blocks.iter().enumerate() {
            if !reach[bi] {
                continue;
            }
            let mut u = |v: LVal| used_by.entry(v).or_default().push(bi as u32);
            for i in &b.insts {
                exc::operands(f, &i.op).into_iter().for_each(&mut u);
                if let LExc::To(_, a) = &i.exc {
                    a.iter().copied().for_each(&mut u);
                }
            }
            match &b.term {
                LTerm::Jump(_, a) => a.iter().copied().for_each(&mut u),
                LTerm::Branch(c, _, a, _, e) => std::iter::once(c).chain(a).chain(e).copied().for_each(&mut u),
                LTerm::Return(v) | LTerm::Yield(v, _) | LTerm::Await(v, _) => u(*v),
                LTerm::Throw(v, e, _) => {
                    u(*v);
                    if let LExc::To(_, a) = e {
                        a.iter().copied().for_each(&mut u);
                    }
                }
                LTerm::Unreachable => {}
            }
        }
        // a block that only tests the next constant, and whose edges pass nothing it computes: the switch skips it (`a || b
        // || c` passes each test's result to the join: `x === 32 || x === 35` read the 35 test's result uncomputed)
        let link = |b: u32, v: LVal| -> bool {
            let bl = &f.blocks[b as usize];
            let LTerm::Branch(_, _, ta, _, ea) = &bl.term else { return false };
            bl.params.is_empty()
                && tests[b as usize].is_some_and(|t| t.0 == v)
                && bl.insts.len() <= 4
                && bl.insts.iter().all(|i| {
                    matches!(i.op, LOp::ConstF64(_) | LOp::F64Cmp(..) | LOp::Opt(OOp::StrictEqNum(..) | OOp::IntCmp(..) | OOp::Conv(_, LTy::I64, _)))
                        && used_by.get(&i.dst).is_none_or(|u| u.iter().all(|x| *x == b))
                        && !ta.contains(&i.dst)
                        && !ea.contains(&i.dst)
                })
        };
        let mut inner: Vec<u32> = Vec::new();
        for b in 0..f.blocks.len() as u32 {
            let Some((v, _)) = tests[b as usize] else { continue };
            if !matches!(f.tys[v as usize], LTy::F64 | LTy::V | LTy::I32 | LTy::I64) {
                continue;
            }
            let mut cases: Vec<(i64, u32, Vec<LVal>)> = Vec::new();
            let (mut x, mut seen) = (b, vec![b]);
            let (e, ea) = loop {
                let LTerm::Branch(_, t, ta, e, ea) = &f.blocks[x as usize].term else { unreachable!() };
                let k = tests[x as usize].unwrap().1;
                if !cases.iter().any(|c| c.0 == k) {
                    cases.push((k, *t, ta.clone()));
                }
                if seen.contains(e) || !link(*e, v) {
                    break (*e, ea.clone());
                }
                x = *e;
                seen.push(x);
            };
            let same_mask = cases.len() >= MIN_MASK
                && cases.iter().all(|c| c.0 >= 0 && c.0 < 64 && c.1 == cases[0].1 && c.2 == cases[0].2);
            if cases.len() >= MIN || same_mask {
                inner.extend(&seen[1..]);
                at.insert(b, (v, cases, e, ea));
            }
        }
        // the inner tests of a chain run only when its head is skipped: no switch of their own
        inner.iter().for_each(|b| {
            at.remove(b);
        });
        Switches { at }
    }

    pub fn has(&self, b: u32) -> bool {
        self.at.contains_key(&b)
    }

    /// the switch's edges
    pub fn edges(&self, b: u32) -> Vec<(u32, &Vec<LVal>)> {
        self.at.get(&b).map(|(_, cases, e, ea)| cases.iter().map(|c| (c.1, &c.2)).chain([(*e, ea)]).collect()).unwrap_or_default()
    }

    /// the value it tests
    pub fn value(&self, b: u32) -> Option<LVal> {
        self.at.get(&b).map(|x| x.0)
    }

    /// The branch of block `b` (`has`) as a switch (or a single 64-bit bitmask test when all cases share one target and lie in 0..63); `edge`: the C of an edge (copies and goto).
    pub fn term(&self, f: &LFunc, fr: &emit_gc::Frame, b: u32, edge: &dyn Fn(u32, &[LVal]) -> String) -> String {
        let (v, cases, e, ea) = &self.at[&b];
        let x = fr.v(*v).to_string();
        if cases.iter().all(|c| c.0 >= 0 && c.0 < 64 && c.1 == cases[0].1 && c.2 == cases[0].2) {
            let mask = cases.iter().fold(0u64, |m, c| m | (1u64 << (c.0 as u32)));
            let hit = edge(cases[0].1, &cases[0].2);
            let miss = edge(*e, ea);
            return match f.tys[*v as usize] {
                LTy::I32 | LTy::I64 => format!("if ((uint64_t){x} < 64ull && (((1ull << (unsigned){x}) & {mask:#x}ull) != 0)) {{ {hit} }} else {{ {miss} }}"),
                LTy::V => format!("{{ int32_t k_; if (tsn2_isnum({x}) && tsn2p_int32_of(tsn2_d({x}), &k_) && (uint32_t)k_ < 64u && (((1ull << (unsigned)k_) & {mask:#x}ull) != 0)) {{ {hit} }} }} {miss}"),
                _ => format!("{{ int32_t k_; if (tsn2p_int32_of({x}, &k_) && (uint32_t)k_ < 64u && (((1ull << (unsigned)k_) & {mask:#x}ull) != 0)) {{ {hit} }} }} {miss}"),
            };
        }
        let mut s = match f.tys[*v as usize] {
            // an integer already (cases are below 1e9 in magnitude)
            LTy::I32 | LTy::I64 => format!("{{ switch ({x}) {{ "),
            // (a tagged value that is not a number is a NaN as a double: no case)
            LTy::V => format!("{{ int32_t k_; if (tsn2p_int32_of(tsn2_d({x}), &k_)) switch (k_) {{ "),
            _ => format!("{{ int32_t k_; if (tsn2p_int32_of({x}, &k_)) switch (k_) {{ "),
        };
        for (k, t, a) in cases {
            let _ = write!(s, "case {k}: {} ", edge(*t, a));
        }
        let _ = write!(s, "}} }} {}", edge(*e, ea));
        s
    }
}

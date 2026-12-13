//! String concatenation: `a + "-" + b + c` and template literals are one operation (OOp::Cat, rt/tsn2_cat.h: the result is
//! allocated once) instead of a string per `+`. An operand that may be an object or a symbol is made a primitive where its `+`
//! was (OOp::CatPart, with that `+`'s exception edge); only the copying is done at the end.
use super::lir::{LExc, LFunc, LInst, LOp, LTy, LVal, Strings};
use super::lir_opt::OOp;
use rustc_hash::{FxHashMap, FxHashSet};

struct Chains {
    /// additions whose result is a string: operands, block
    adds: FxHashMap<LVal, (LVal, LVal, usize)>,
    /// those whose only reader is another one
    inner: FxHashSet<LVal>,
    empty: FxHashSet<LVal>,
}

impl Chains {
    fn parts(&self, v: LVal, out: &mut Vec<LVal>) {
        let (a, b, _) = self.adds[&v];
        for x in [a, b] {
            if self.inner.contains(&x) {
                self.parts(x, out);
            } else if !self.empty.contains(&x) {
                out.push(x);
            }
        }
    }
}

pub fn run(f: &mut LFunc, strs: &Strings) {
    // what is a string, and (prim) what has no ToPrimitive to run
    let mut string: FxHashSet<LVal> = FxHashSet::default();
    let mut prim: FxHashSet<LVal> = FxHashSet::default();
    let mut empty: FxHashSet<LVal> = FxHashSet::default();
    let mut all: Vec<(LVal, LVal, LVal, usize)> = Vec::new();
    for (k, b) in f.blocks.iter().enumerate() {
        for i in &b.insts {
            match &i.op {
                // (a BigInt constant is a marked ConstStr: a primitive, not a string)
                LOp::ConstStr(s) if strs.list[*s as usize].starts_with(super::emit_c::BIGINT_MARK) => {
                    prim.insert(i.dst);
                }
                LOp::ConstStr(s) => {
                    string.insert(i.dst);
                    if strs.list[*s as usize].is_empty() {
                        empty.insert(i.dst);
                    }
                }
                LOp::VToStr(_) | LOp::VTypeof(_) => {
                    string.insert(i.dst);
                }
                LOp::BoxF64(_) | LOp::BoxBool(_) => {
                    prim.insert(i.dst);
                }
                LOp::VAdd(x, y) => all.push((i.dst, *x, *y, k)),
                _ => {}
            }
        }
    }
    if all.is_empty() || string.is_empty() {
        return;
    }
    loop {
        let n = string.len();
        for (d, x, y, _) in &all {
            if string.contains(x) || string.contains(y) {
                string.insert(*d);
            }
        }
        if string.len() == n {
            break;
        }
    }
    let mut uses: FxHashMap<LVal, u32> = FxHashMap::default();
    for v in super::emit_c::reads(f) {
        *uses.entry(v).or_default() += 1;
    }
    let edges: Vec<Vec<u32>> = f.blocks.iter().map(|b| super::emit_c::succs(b).iter().map(|x| x.0).collect()).collect();
    let hot = super::predict::on_cycle(&edges);
    let mut c = Chains { adds: all.iter().filter(|a| string.contains(&a.0)).map(|a| (a.0, (a.1, a.2, a.3))).collect(), inner: FxHashSet::default(), empty };
    for (x, y, k) in c.adds.values() {
        for o in [x, y] {
            // (in a loop only with what the same round of it made)
            if let Some(a) = c.adds.get(o)
                && uses[o] == 1
                && (a.2 == *k || !hot[*k])
            {
                c.inner.insert(*o);
            }
        }
    }
    let mut to_part: FxHashSet<LVal> = FxHashSet::default();
    for b in 0..f.blocks.len() {
        if !f.blocks[b].insts.iter().any(|i| c.adds.contains_key(&i.dst)) {
            continue;
        }
        let mut out: Vec<LInst> = Vec::with_capacity(f.blocks[b].insts.len() + 4);
        for mut i in std::mem::take(&mut f.blocks[b].insts) {
            let Some(&(x, y, _)) = c.adds.get(&i.dst) else {
                out.push(i);
                continue;
            };
            let inner = c.inner.contains(&i.dst);
            if !inner && !c.inner.contains(&x) && !c.inner.contains(&y) {
                if c.empty.contains(&x) && c.empty.contains(&y) {
                    i.op = LOp::Opt(OOp::Cat(vec![]));
                    i.exc = LExc::None;
                    out.push(i);
                    continue;
                }
                if c.empty.contains(&x) && string.contains(&y) {
                    i.op = LOp::Opt(OOp::Raw("$0".into(), vec![y], true));
                    i.exc = LExc::None;
                    out.push(i);
                    continue;
                }
                if c.empty.contains(&y) && string.contains(&x) {
                    i.op = LOp::Opt(OOp::Raw("$0".into(), vec![x], true));
                    i.exc = LExc::None;
                    out.push(i);
                    continue;
                }
                for o in [x, y] {
                    if uses[&o] == 1 && string.contains(&o) && !c.adds.contains_key(&o) {
                        to_part.insert(o);
                    }
                }
                i.op = LOp::Opt(OOp::Cat(vec![x, y]));
                out.push(i);
                continue;
            }
            for o in [x, y] {
                if uses[&o] == 1 && string.contains(&o) && !c.adds.contains_key(&o) {
                    to_part.insert(o);
                }
            }
            // (one operand is a string: at most the other one needs it)
            if let Some(&o) = [x, y].iter().find(|o| !string.contains(o) && !prim.contains(o)) {
                out.push(LInst { dst: o, op: LOp::Opt(OOp::CatPart(false, o)), exc: std::mem::replace(&mut i.exc, LExc::None), src: i.src });
                let d = f.tys.len() as LVal;
                f.tys.push(LTy::V);
                out.last_mut().unwrap().dst = d;
                let e = c.adds.get_mut(&i.dst).unwrap();
                if o == x {
                    e.0 = d;
                } else {
                    e.1 = d;
                }
            }
            if !inner {
                out.push(i);
            }
        }
        f.blocks[b].insts = out;
    }
    // the parts are known now
    for (&d, &(x, y, _)) in &c.adds {
        if !c.inner.contains(&d) && (c.inner.contains(&x) || c.inner.contains(&y)) {
            let mut p = Vec::new();
            c.parts(d, &mut p);
            if p.len() == 1 && string.contains(&p[0]) {
                to_part.remove(&p[0]);
            }
        }
    }
    for i in f.blocks.iter_mut().flat_map(|b| &mut b.insts) {
        match &i.op {
            LOp::VAdd(..) if c.adds.contains_key(&i.dst) => {
                let mut p = Vec::new();
                c.parts(i.dst, &mut p);
                i.op = if p.len() == 1 && string.contains(&p[0]) {
                    LOp::Opt(OOp::Raw("$0".into(), vec![p[0]], true))
                } else {
                    LOp::Opt(OOp::Cat(p))
                };
                i.exc = LExc::None;
            }
            LOp::VToStr(x) if to_part.contains(&i.dst) => i.op = LOp::Opt(OOp::CatPart(true, *x)),
            _ => {}
        }
    }
}

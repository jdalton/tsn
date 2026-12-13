//! Measurement only (TSN_V2_REACH=<file>; REPORT-v2pi §30): how much code name-based reachability could leave out. Nothing
//! is removed. For each function, under which rules it is unreachable from the module inits:
//!   bit 0  the solve already proves it never called (predict_reach.rs)
//!   bit 1  V: a function whose object is only stored in module variables needs a live load of one of them
//!   bit 2  V + C: the same for cells (captured variables)
//!   bit 3  V + C + M: a class needs a live use of its value, a method or accessor also a live mention of its name
//!   bit 4  V + C + M + P: a function stored as a property (object literal, `o.k = f`) needs a live mention of its name
//! M and P take "no computed key reaches it" for granted, so bits 3 and 4 are upper bounds, not proofs. A mention: a named
//! property operation or a string constant in a live function (not the definition itself), or a name of TSN_V2_REACH_NAMES.
use super::hir::DeclId;
use super::mir::{self, ClassOp, Const, Func, Op, Term, ValId};
use super::predict::{Predictions, operands};
use rustc_hash::{FxHashMap, FxHashSet};

type CellId = (u32, ValId);

#[derive(Clone, Copy, PartialEq)]
struct Rules {
    cells: bool,
    methods: bool,
    props: bool,
}

/// What has to be live, besides the function making it, for a function object to be reachable through one of its uses.
#[derive(Clone, Debug, PartialEq, Eq, Hash)]
enum Need {
    Var(DeclId),
    Cell(CellId),
    Name(String),
}

/// One use of a function object: reachable when every need is live.
struct Use {
    maker: u32,
    f: u32,
    needs: Vec<Need>,
}

/// The cells each function's environment may hold: unified per capture position.
fn cell_classes(funcs: &[Func], fidx: &FxHashMap<DeclId, u32>) -> impl Fn(CellId) -> CellId + use<> {
    let mut parent: FxHashMap<CellId, CellId> = FxHashMap::default();
    fn find(p: &FxHashMap<CellId, CellId>, mut x: CellId) -> CellId {
        while let Some(&y) = p.get(&x) {
            if y == x {
                break;
            }
            x = y;
        }
        x
    }
    let mut join = |a: CellId, b: CellId| {
        let (a, b) = (find(&parent, a), find(&parent, b));
        if a != b {
            parent.insert(a.max(b), a.min(b));
        }
    };
    let mut envs: FxHashMap<(u32, u32), Vec<ValId>> = FxHashMap::default();
    for (fi, f) in funcs.iter().enumerate() {
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::EnvCell(n) = i.op {
                envs.entry((fi as u32, n)).or_default().push(i.dst);
            }
        }
    }
    for (fi, f) in funcs.iter().enumerate() {
        let fi = fi as u32;
        for b in &f.blocks {
            for i in &b.insts {
                if let Op::MakeClosure(d, cs) = &i.op
                    && let Some(&t) = fidx.get(d)
                {
                    for (n, &c) in cs.iter().enumerate() {
                        for &e in envs.get(&(t, n as u32)).map_or(&[][..], |v| v) {
                            join((fi, c), (t, e));
                        }
                    }
                }
            }
            for (t, args) in mir::edges(b) {
                for (&p, &a) in f.blocks[t as usize].params.iter().zip(args) {
                    if f.tys[a as usize] == mir::MTy::Cell || f.tys[p as usize] == mir::MTy::Cell {
                        join((fi, a), (fi, p));
                    }
                }
            }
        }
    }
    move |x| find(&parent, x)
}

fn live(funcs: &[Func], fidx: &FxHashMap<DeclId, u32>, inits: &[DeclId], names0: &FxHashSet<String>, cls: &dyn Fn(CellId) -> CellId, r: Rules) -> (Vec<bool>, Vec<u32>) {
    // per function: the uses of the function objects it makes, and what it mentions once it is live
    let mut uses: Vec<Use> = Vec::new();
    let mut calls: Vec<Vec<u32>> = vec![Vec::new(); funcs.len()];
    let mut says: Vec<Vec<Need>> = vec![Vec::new(); funcs.len()];
    for (fi, f) in funcs.iter().enumerate() {
        let fx = fi as u32;
        let mut def: FxHashMap<ValId, &Op> = FxHashMap::default();
        // (value → the instructions that read it; None: a terminator or an edge)
        let mut reads: FxHashMap<ValId, Vec<Option<&mir::Inst>>> = FxHashMap::default();
        for b in &f.blocks {
            for i in &b.insts {
                def.insert(i.dst, &i.op);
                for x in operands(&i.op) {
                    reads.entry(x).or_default().push(Some(i));
                }
            }
            for (_, args) in mir::edges(b) {
                args.iter().for_each(|&x| reads.entry(x).or_default().push(None));
            }
            match &b.term {
                Term::Branch(x, ..) | Term::Return(x) | Term::Throw(x, ..) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } => reads.entry(*x).or_default().push(None),
                Term::Jump(..) | Term::Unreachable => {}
            }
        }
        let key_of = |v: &ValId| match def.get(v) {
            Some(Op::Const(Const::Str(k))) => Some(k.clone()),
            _ => None,
        };
        // the ways the value `v` can reach other code (each a list of needs; one empty list: at once)
        fn ways(v: ValId, r: Rules, fx: u32, reads: &FxHashMap<ValId, Vec<Option<&mir::Inst>>>, def: &FxHashMap<ValId, &Op>, cls: &dyn Fn(CellId) -> CellId, depth: u32) -> Vec<Vec<Need>> {
            let mut out = Vec::new();
            for u in reads.get(&v).map_or(&[][..], |x| x) {
                let Some(i) = u else {
                    out.push(vec![]);
                    continue;
                };
                match &i.op {
                    Op::StoreModVar(d, x) if *x == v => out.push(vec![Need::Var(*d)]),
                    Op::NewCell(_) if r.cells => out.push(vec![Need::Cell(cls((fx, i.dst)))]),
                    Op::StoreCell(c, x) if r.cells && *x == v && *c != v => out.push(vec![Need::Cell(cls((fx, *c)))]),
                    // the class's own definition: not a use; what it makes of the constructor's closure is
                    Op::Class(ClassOp::MakeClass { .. }, xs) if r.methods && xs[0] == v && depth < 4 => out.extend(ways(i.dst, r, fx, reads, def, cls, depth + 1)),
                    Op::Class(ClassOp::DefineMethod { .. } | ClassOp::DefineField, xs) if r.methods && xs[0] == v && xs[2] != v => {}
                    Op::GetProp(o, k) if r.methods && *o == v && k == "prototype" && matches!(def.get(&v), Some(Op::Class(ClassOp::MakeClass { .. }, _))) => {
                        let only_defs = reads.get(&i.dst).is_none_or(|us| us.iter().all(|u| u.is_some_and(|j| matches!(&j.op, Op::Class(ClassOp::DefineMethod { .. }, xs) if xs[0] == i.dst && xs[2] != i.dst))));
                        if !only_defs {
                            out.push(vec![]);
                        }
                    }
                    Op::Class(ClassOp::DefineMethod { .. }, xs) if r.methods && xs[2] == v && xs[0] != v => match def.get(&xs[1]) {
                        Some(Op::Const(Const::Str(k))) => {
                            // the class it is defined on: when its value is at hand, the class must be live too
                            let c = match def.get(&xs[0]) {
                                Some(Op::GetProp(o, p)) if p == "prototype" => *o,
                                _ => xs[0],
                            };
                            let name = Need::Name(k.clone());
                            match def.get(&c) {
                                Some(Op::Class(ClassOp::MakeClass { .. }, _)) if depth < 4 => out.extend(ways(c, r, fx, reads, def, cls, depth + 1).into_iter().map(|mut w| {
                                    w.push(name.clone());
                                    w
                                })),
                                _ => out.push(vec![name]),
                            }
                        }
                        _ => out.push(vec![]),
                    },
                    Op::NewObj(ks, xs) if r.props => out.extend(ks.iter().zip(xs).filter(|x| *x.1 == v).map(|x| vec![Need::Name(x.0.clone())])),
                    Op::SetProp(o, k, x) if r.props && *x == v && *o != v => out.push(vec![Need::Name(k.clone())]),
                    _ => out.push(vec![]),
                }
            }
            out
        }
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::MakeClosure(d, _) | Op::FuncObj(d) => {
                    if let Some(&t) = fidx.get(d) {
                        uses.extend(ways(i.dst, r, fx, &reads, &def, cls, 0).into_iter().map(|needs| Use { maker: fx, f: t, needs }));
                    }
                }
                Op::CallDirect(d, _) => calls[fi].extend(fidx.get(d)),
                Op::LoadModVar(d) => says[fi].push(Need::Var(*d)),
                Op::LoadCell(c) => says[fi].push(Need::Cell(cls((fx, *c)))),
                Op::GetProp(_, k) | Op::CallMethod(_, k, ..) | Op::LoadMethod(_, k) => says[fi].push(Need::Name(k.clone())),
                // a setter named k
                Op::SetProp(_, k, x) if !matches!(def.get(x), Some(Op::MakeClosure(..) | Op::FuncObj(_))) => says[fi].push(Need::Name(k.clone())),
                Op::Const(Const::Str(k)) => {
                    let only_def = reads.get(&i.dst).is_some_and(|us| {
                        us.iter().all(|u| u.is_some_and(|j| matches!(&j.op, Op::Class(ClassOp::DefineMethod { .. } | ClassOp::DefineField, xs) if key_of(&xs[1]).is_some() && xs[1] == i.dst && xs[2] != i.dst)))
                    });
                    if !only_def {
                        says[fi].push(Need::Name(k.clone()));
                    }
                }
                _ => {}
            }
        }
    }
    let mut l = vec![false; funcs.len()];
    // why each function is live: 1 called directly, 2 its object is used at once (an argument, a result, an array element, ...),
    // 4 a module variable, 8 a cell, 16 a name
    let mut why = vec![0u32; funcs.len()];
    let mut have: FxHashSet<Need> = names0.iter().map(|n| Need::Name(n.clone())).collect();
    let mut st: Vec<u32> = inits.iter().filter_map(|d| fidx.get(d).copied()).collect();
    loop {
        while let Some(x) = st.pop() {
            if std::mem::replace(&mut l[x as usize], true) {
                continue;
            }
            st.extend(&calls[x as usize]);
            calls[x as usize].iter().for_each(|&t| why[t as usize] |= 1);
            have.extend(says[x as usize].iter().cloned());
        }
        uses.retain(|u| {
            let go = l[u.maker as usize] && u.needs.iter().all(|n| have.contains(n));
            if go {
                st.push(u.f);
                why[u.f as usize] |= u.needs.iter().fold(if u.needs.is_empty() { 2 } else { 0 }, |m, n| m | match n {
                    Need::Var(_) => 4,
                    Need::Cell(_) => 8,
                    Need::Name(_) => 16,
                });
            }
            !go
        });
        if st.is_empty() {
            return (l, why);
        }
    }
}

pub fn report(funcs: &[Func], inits: &[DeclId], preds: &Predictions) -> Result<(), String> {
    let Some(path) = std::env::var_os("TSN_V2_REACH").filter(|v| !v.is_empty()) else { return Ok(()) };
    let fidx: FxHashMap<DeclId, u32> = funcs.iter().enumerate().map(|(i, f)| (f.id, i as u32)).collect();
    let names0: FxHashSet<String> = match std::env::var_os("TSN_V2_REACH_NAMES") {
        Some(p) => std::fs::read_to_string(&p).map_err(|e| format!("v2: TSN_V2_REACH_NAMES: {e}"))?.lines().map(String::from).collect(),
        None => FxHashSet::default(),
    };
    let cls = cell_classes(funcs, &fidx);
    let rules = |cells, methods, props| Rules { cells, methods, props };
    let ls: Vec<(Vec<bool>, Vec<u32>)> = [rules(false, false, false), rules(true, false, false), rules(true, true, false), rules(true, true, true)].into_iter().map(|r| live(funcs, &fidx, inits, &names0, &cls, r)).collect();
    let mut o = String::new();
    for (i, f) in funcs.iter().enumerate() {
        let mut m = preds.funcs.get(&f.id).is_some_and(|p| p.dead_fn) as u32;
        for (b, l) in ls.iter().enumerate() {
            m |= (!l.0[i] as u32) << (b + 1);
        }
        let n: usize = f.blocks.iter().map(|b| b.insts.len() + 1).sum();
        let at = f.locs.first().map_or(String::new(), |l| format!("{}:{}", l.url, l.line));
        o.push_str(&format!("{:016x}\t{m}\t{n}\t{}\t{}\t{at}\n", f.id.0, ls[3].1[i], f.name.replace(['\t', '\n'], " ")));
    }
    std::fs::write(&path, o).map_err(|e| format!("v2: TSN_V2_REACH: {e}"))
}

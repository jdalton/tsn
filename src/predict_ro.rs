//! Read-only parameters across direct calls: the parameter summary behind `G::flow`'s rule that a literal passed to a
//! parameter that only observes it does not escape (docs/design-v2-ir.md §3.5, "parameter summaries").
//!
//! A parameter is *read-only* when everything its function does with it is one of:
//!   - read a named key (`p.k`: the key must be an own data property of the literal, checked where the literal is kept
//!     out), read a computed key (`p[x]`: any key, `ANY`: no accessor may be inherited from Object.prototype),
//!   - test it (truthiness, nullish, `!`, `typeof`, `===` / `!==`, `p instanceof C` when the program names no
//!     Symbol.hasInstance, `k in p`),
//!   - hand it to `Array.isArray` or as the object of `Object.hasOwn` (built-ins that run no code of it; checked intact
//!     where the literal is kept out: `NAT_*` entries),
//!   - pass it to a read-only parameter of a function called directly (the summaries are a greatest fixpoint over the
//!     program: a recursive call keeps the parameter read-only; the callee's keys count as the caller's).
//!   - capture it by value in a closure (`MakeClosure`, the slot read with `EnvVal`) whose uses of the slot are read-only
//!     in the same sense: an environment slot k of function g is entry `nparams(g) + k` of g's summary (`flow` keeps the
//!     literals out of `NK::Env(g, k)` as out of a parameter);
//!   - return it, in a function whose every `return` returns that parameter (`ret_params`): a call of it gives the
//!     argument back (`G::call_fn`), and a caller that hands its own parameter there must use the result read-only too
//!     (the result is an alias of the caller's parameter: `aobject(x)` returning x).
//! It is not stored, thrown, captured by a cell, called on, merged or passed anywhere else. What such a function reads
//! of the literal is all that may leave it: the literal's contents escape (`leak_contents`), the literal does not.
use super::*;

/// Key entry: the parameter is read at a computed key
pub(super) const ANY: &str = "\0any";
/// A computed-key read whose result is only tested (`test_only`): as `ANY` for the accessors, but nothing it reads goes
/// anywhere, so the object's contents do not leak
pub(super) const ANY_T: &str = "\0any:tested";
/// Key entries: the parameter is handed to this built-in (`\0nat:<global>.<method>`)
pub(super) const NAT_ISARRAY: &str = "\0nat:Array.isArray";
pub(super) const NAT_HASOWN: &str = "\0nat:Object.hasOwn";

/// Values of a function that are one of its parameters / by-value slots (summary entry index), other than the
/// Param / EnvVal ops: `RequireObjectCoercible` of it, a block parameter only it reaches, a call returning it
pub(super) type Alias = FxHashMap<ValId, u32>;

struct Use {
    ok: bool,
    keys: Vec<String>,
    /// (callee, parameter) this parameter is passed to
    calls: Vec<(u32, u32)>,
}

fn add(keys: &mut Vec<String>, k: &str) {
    if !keys.iter().any(|x| x == k) {
        keys.push(k.to_string());
    }
}

/// The parameter every `return` of function f returns (None: none such, or f is a generator / async function, a class
/// constructor, a module's init, or returns its rest parameter): a call of f gives that argument back.
pub(super) fn ret_params(funcs: &[mir::Func]) -> Vec<Option<u32>> {
    funcs
        .par_iter()
        .map(|f| {
            if is_gen(f) || f.is_init || !matches!(f.kind, FnKind::Normal | FnKind::Arrow | FnKind::Method) {
                return None;
            }
            let nfixed = if f.rest { f.nparams.saturating_sub(1) } else { f.nparams };
            let param = |x: ValId| f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == x).and_then(|i| match i.op {
                Op::Param(n) if n < nfixed => Some(n),
                _ => None,
            });
            let mut r = None;
            for b in &f.blocks {
                if let Term::Return(x) = &b.term {
                    if ret_const(f, *x).is_some() {
                        continue; // (a constant: `ret_consts`)
                    }
                    let j = param(*x)?;
                    if r.is_some_and(|r| r != j) {
                        return None;
                    }
                    r = Some(j);
                }
            }
            r
        })
        .collect()
}

/// a returned value that is a primitive constant: its abstract value
fn ret_const(f: &mir::Func, x: ValId) -> Option<AV> {
    match &f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == x)?.op {
        Op::Const(mir::Const::Undef) => Some(AV::prim(P_UNDEF)),
        Op::Const(mir::Const::Null) => Some(AV::prim(P_NULL)),
        Op::Const(mir::Const::Bool(_)) => Some(AV::prim(P_BOOL)),
        Op::Const(mir::Const::Str(_)) => Some(AV::prim(P_STR)),
        Op::Const(mir::Const::Num(_)) => Some(AV::num(Range::ANY)),
        _ => None,
    }
}

/// what the functions `ret_params` names return besides their parameter: the constants of their other returns
pub(super) fn ret_consts(funcs: &[mir::Func], rets: &[Option<u32>]) -> Vec<AV> {
    funcs
        .par_iter()
        .zip(rets.par_iter())
        .map(|(f, r)| {
            let mut v = AV::default();
            if r.is_some() {
                for b in &f.blocks {
                    if let Term::Return(x) = &b.term
                        && let Some(c) = ret_const(f, *x)
                    {
                        v.join(&c);
                    }
                }
            }
            v
        })
        .collect()
}

/// One function's parameters and by-value environment slots, before the calls are resolved.
fn uses(f: &mir::Func, fidx: &FxHashMap<DeclId, u32>, funcs: &[mir::Func], rets: &[Option<u32>], fi: usize, hasinst: bool, sc: &FxHashMap<ValId, u32>, tonly: Option<&Vec<bool>>) -> (Vec<Use>, Alias) {
    let np = f.nparams as usize;
    let ncap = f.ncaptures as usize;
    let mut pv: FxHashMap<ValId, usize> = FxHashMap::default();
    let mut direct_pv: FxHashSet<ValId> = FxHashSet::default();
    let mut conflict: FxHashSet<usize> = FxHashSet::default();
    let mut conflict_phi: FxHashSet<ValId> = FxHashSet::default();
    let mut globals: FxHashMap<ValId, &str> = FxHashMap::default();
    let mut cell_slot = vec![false; ncap];
    let mut nullish: FxHashSet<ValId> = FxHashSet::default();
    for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
        match &i.op {
            Op::Const(mir::Const::Null | mir::Const::Undef) => {
                nullish.insert(i.dst);
            }
            Op::Param(n) if (*n as usize) < np => {
                pv.insert(i.dst, *n as usize);
                direct_pv.insert(i.dst);
            }
            Op::EnvVal(k) if (*k as usize) < ncap => {
                pv.insert(i.dst, np + *k as usize);
                direct_pv.insert(i.dst);
            }
            Op::EnvCell(k) if (*k as usize) < ncap => cell_slot[*k as usize] = true,
            Op::Global(g) => {
                globals.insert(i.dst, g.as_str());
            }
            _ => {}
        }
    }
    // the result of a call of a function that returns its parameter j, given one of ours there: the same value; a block
    // parameter that one of ours reaches along an edge (`p = p === undefined ? {} : p`), when no other of ours does:
    // its uses are that one's (whatever else reaches it is no concern of the summary)
    loop {
        let mut grew = false;
        let mut phi: FxHashMap<ValId, Option<usize>> = FxHashMap::default();
        for b in &f.blocks {
            let edges: Vec<(u32, &Vec<ValId>)> = match &b.term {
                Term::Jump(t, a) => vec![(*t, a)],
                Term::Branch(_, t, ta, e, ea) => vec![(*t, ta), (*e, ea)],
                _ => Vec::new(),
            };
            for (t, a) in edges {
                for (j, x) in a.iter().enumerate() {
                    let (Some(&n), Some(&bp)) = (pv.get(x), f.blocks[t as usize].params.get(j)) else { continue };
                    let e = phi.entry(bp).or_insert(Some(n));
                    if *e != Some(n) {
                        *e = None;
                    }
                }
            }
        }
        for (bp, n) in phi {
            match (n, pv.get(&bp)) {
                (Some(n), None) => {
                    pv.insert(bp, n);
                    grew = true;
                }
                (Some(n), Some(&m)) if m == n => {}
                _ => {
                    // (two of ours merged: neither is read-only through it)
                    if let Some(&m) = pv.get(&bp) {
                        conflict.insert(m);
                    }
                    if let Some(n) = n {
                        conflict.insert(n);
                    }
                    conflict_phi.insert(bp);
                }
            }
        }
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            // (`const { a } = p`: RequireObjectCoercible gives p back)
            if let Op::Prim(Prim::RequireObjectCoercible, xs) = &i.op
                && !pv.contains_key(&i.dst)
                && let [x] = xs.as_slice()
                && let Some(&n) = pv.get(x)
            {
                pv.insert(i.dst, n);
                grew = true;
            }
            if let Op::CallDirect(d, args) = &i.op
                && !pv.contains_key(&i.dst)
                && let Some(j) = fidx.get(d).and_then(|&g| rets[g as usize])
                && let Some(&n) = args.get(j as usize).and_then(|a| pv.get(a))
            {
                pv.insert(i.dst, n);
                grew = true;
            }
        }
        if !grew {
            break;
        }
    }
    let mut u: Vec<Use> = (0..np + ncap).map(|_| Use { ok: true, keys: Vec::new(), calls: Vec::new() }).collect();
    if f.rest && np > 0 {
        u[np - 1].ok = false;
    }
    for (k, &c) in cell_slot.iter().enumerate() {
        if c {
            u[np + k].ok = false; // (a cell: the closure may write it)
        }
    }
    for &n in &conflict {
        u[n].ok = false;
    }
    // an edge passing one of ours to the block parameter that stands for it: no use of its own
    let along = |pv: &FxHashMap<ValId, usize>, t: u32, j: usize, x: &ValId| -> bool {
        let bp = f.blocks[t as usize].params.get(j);
        bp.is_some_and(|bp| !conflict_phi.contains(bp) && pv.get(bp).is_some() && pv.get(bp) == pv.get(x))
    };
    let bad = |u: &mut Vec<Use>, x: &ValId| {
        if let Some(&n) = pv.get(x) {
            u[n].ok = false;
        }
    };
    for b in &f.blocks {
        for i in &b.insts {
            match &i.op {
                Op::GetProp(o, k) if pv.contains_key(o) => add(&mut u[pv[o]].keys, k),
                Op::GetElem(o, x) if pv.contains_key(o) && o != x => {
                    let tested = tonly.and_then(|t| t.get(i.dst as usize)).copied().unwrap_or(false);
                    add(&mut u[pv[o]].keys, if tested { ANY_T } else { ANY });
                    bad(&mut u, x);
                }
                Op::Truthy(_) | Op::IsNullish(_) | Op::Unary(UnOp::Not | UnOp::Typeof, _) | Op::Bin(BinOp::StrictEq | BinOp::StrictNe, _, _) => {}
                // (`x instanceof C`: a walk of x's prototype chain, no code of it unless C has a Symbol.hasInstance method;
                // `k in o`: o's [[HasProperty]], no code; k is converted to a key)
                Op::Bin(BinOp::InstanceOf, a, c) if !hasinst && a != c => bad(&mut u, c),
                Op::Bin(BinOp::In, k, o) if pv.contains_key(o) && k != o => bad(&mut u, k),
                // (`o == null`: no conversion of either side)
                Op::Bin(BinOp::LooseEq | BinOp::LooseNe, a, b) if nullish.contains(a) || nullish.contains(b) => {}
                Op::CallMethod(o, m, args, _) if globals.get(o) == Some(&"Array") && m == "isArray" && args.len() == 1 && pv.contains_key(&args[0]) => {
                    add(&mut u[pv[&args[0]]].keys, NAT_ISARRAY);
                }
                Op::CallMethod(o, m, args, _) if globals.get(o) == Some(&"Object") && m == "hasOwn" && args.len() == 2 && pv.contains_key(&args[0]) && args[0] != args[1] => {
                    add(&mut u[pv[&args[0]]].keys, NAT_HASOWN);
                    bad(&mut u, &args[1]);
                }
                Op::MakeClosure(d, caps) => {
                    // a value captured by a closure whose slot holds the value (`EnvVal`): that slot's summary
                    let g = fidx.get(d).copied();
                    for (k, x) in caps.iter().enumerate() {
                        let Some(&n) = pv.get(x) else { continue };
                        match g {
                            Some(g) if !funcs[g as usize].blocks.iter().flat_map(|b| b.insts.iter()).any(|i| matches!(i.op, Op::EnvCell(c) if c as usize == k)) => {
                                u[n].calls.push((g, funcs[g as usize].nparams + k as u32));
                            }
                            _ => u[n].ok = false,
                        }
                    }
                }
                Op::Prim(Prim::RequireObjectCoercible, xs) if xs.len() == 1 => {}
                // (a call of a function `static_callees` knows, `this` undefined: as a direct call of it)
                Op::Call(c, t, args) if sc.contains_key(c) && nullish.contains(t) && !args.contains(c) => {
                    // (the callee itself is called: not a read-only use of it)
                    bad(&mut u, c);
                    let g = sc[c];
                    let cf = &funcs[g as usize];
                    let nfixed = if cf.rest { cf.nparams.saturating_sub(1) } else { cf.nparams } as usize;
                    for (j, x) in args.iter().enumerate() {
                        if let Some(&n) = pv.get(x) {
                            if j < nfixed {
                                u[n].calls.push((g, j as u32));
                            } else if cf.rest {
                                u[n].ok = false;
                            }
                        }
                    }
                }
                Op::CallDirect(d, args) => match fidx.get(d) {
                    Some(&g) => {
                        let cf = &funcs[g as usize];
                        let nfixed = if cf.rest { cf.nparams.saturating_sub(1) } else { cf.nparams } as usize;
                        for (j, x) in args.iter().enumerate() {
                            if let Some(&n) = pv.get(x) {
                                if j < nfixed {
                                    u[n].calls.push((g, j as u32));
                                } else {
                                    u[n].ok = false;
                                }
                            }
                        }
                    }
                    None => args.iter().for_each(|x| bad(&mut u, x)),
                },
                op => {
                    for x in operands(op) {
                        bad(&mut u, &x);
                    }
                }
            }
            if let mir::Exc::To(_, a) = &i.exc {
                for x in a {
                    bad(&mut u, x);
                }
            }
        }
        match &b.term {
            Term::Jump(t, a) => a.iter().enumerate().filter(|(j, x)| !along(&pv, *t, *j, x)).for_each(|(_, x)| bad(&mut u, x)),
            Term::Branch(_, t, ta, e, ea) => {
                ta.iter().enumerate().filter(|(j, x)| !along(&pv, *t, *j, x)).for_each(|(_, x)| bad(&mut u, x));
                ea.iter().enumerate().filter(|(j, x)| !along(&pv, *e, *j, x)).for_each(|(_, x)| bad(&mut u, x));
            }
            // (returning the parameter `ret_params` names: callers get their argument back)
            Term::Return(x) if pv.get(x).is_some_and(|&n| rets[fi].is_some_and(|j| j as usize == n)) => {}
            Term::Return(x) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } => bad(&mut u, x),
            Term::Throw(x, e, _) => {
                bad(&mut u, x);
                if let mir::Exc::To(_, a) = e {
                    a.iter().for_each(|x| bad(&mut u, x));
                }
            }
            Term::Unreachable => {}
        }
    }
    // (generators and async functions run their bodies later, on a copy of their arguments)
    if is_gen(f) {
        u.iter_mut().for_each(|x| x.ok = false);
    }
    // (the values that are one of ours, other than the Param / EnvVal ops themselves: what `G` drops the kept-out
    // literals from with the parameter)
    let alias = pv
        .into_iter()
        .filter(|(x, n)| !conflict.contains(n) && !conflict_phi.contains(x) && !direct_pv.contains(x))
        .map(|(x, n)| (x, n as u32))
        .collect();
    (u, alias)
}

/// By-value environment slots that hold one function of the program: (function, slot) → that function, when every
/// `MakeClosure` of the function captures there a `MakeClosure` of it (a nested function declaration the closure calls).
fn env_fns(funcs: &[mir::Func], fidx: &FxHashMap<DeclId, u32>) -> FxHashMap<(u32, u32), u32> {
    let mut seen: FxHashMap<(u32, u32), Option<u32>> = FxHashMap::default();
    for f in funcs {
        let def: FxHashMap<ValId, &Op> = f.blocks.iter().flat_map(|b| b.insts.iter()).map(|i| (i.dst, &i.op)).collect();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            let Op::MakeClosure(d, caps) = &i.op else { continue };
            let Some(&g) = fidx.get(d) else { continue };
            for (k, x) in caps.iter().enumerate() {
                let callee = match def.get(x) {
                    Some(Op::MakeClosure(e, _)) => fidx.get(e).copied(),
                    _ => None,
                };
                let e = seen.entry((g, k as u32)).or_insert(callee);
                if *e != callee {
                    *e = None;
                }
            }
        }
    }
    seen.into_iter().filter_map(|(k, v)| v.map(|v| (k, v))).collect()
}

/// Parameters every call leaves undefined, (function, parameter): of functions only called directly (no `FuncObj` /
/// `MakeClosure` of them anywhere, not a module's init), whose every `CallDirect` passes nothing or the constant
/// undefined there (a default parameter value then always applies).
fn undef_params(funcs: &[mir::Func], fidx: &FxHashMap<DeclId, u32>) -> FxHashSet<(u32, u32)> {
    let mut valued = vec![false; funcs.len()];
    let mut passed: FxHashSet<(u32, u32)> = FxHashSet::default();
    for f in funcs {
        let def: FxHashMap<ValId, &Op> = f.blocks.iter().flat_map(|b| b.insts.iter()).map(|i| (i.dst, &i.op)).collect();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::FuncObj(d) | Op::MakeClosure(d, _) => {
                    if let Some(&g) = fidx.get(d) {
                        valued[g as usize] = true;
                    }
                }
                Op::CallDirect(d, args) => {
                    if let Some(&g) = fidx.get(d) {
                        for (j, x) in args.iter().enumerate() {
                            if !matches!(def.get(x), Some(Op::Const(mir::Const::Undef))) {
                                passed.insert((g, j as u32));
                            }
                        }
                    }
                }
                _ => {}
            }
        }
    }
    let mut out = FxHashSet::default();
    for (g, f) in funcs.iter().enumerate() {
        if valued[g] || f.is_init {
            continue;
        }
        let nfixed = if f.rest { f.nparams.saturating_sub(1) } else { f.nparams };
        for p in 0..nfixed {
            if !passed.contains(&(g as u32, p)) {
                out.insert((g as u32, p));
            }
        }
    }
    out
}

/// Per function, the callees of its `Call`s that are one function of the program wherever they come from: a closure
/// made there, a by-value captured function (`env_fns`), or a block parameter all of whose incoming values are such
/// (an incoming parameter every call leaves undefined, `undef_params`, does not count: `p = p === undefined ? () => {} : p`).
pub(super) fn static_callees(funcs: &[mir::Func], fidx: &FxHashMap<DeclId, u32>) -> Vec<FxHashMap<ValId, u32>> {
    let (env, undef) = rayon::join(|| env_fns(funcs, fidx), || undef_params(funcs, fidx));
    funcs
        .par_iter()
        .enumerate()
        .map(|(fi, f)| {
            let def: FxHashMap<ValId, &Op> = f.blocks.iter().flat_map(|b| b.insts.iter()).map(|i| (i.dst, &i.op)).collect();
            // (a block parameter's incoming values; None: a block an exception edge enters)
            let mut ins: FxHashMap<ValId, Option<Vec<ValId>>> = FxHashMap::default();
            let edge = |t: usize, xs: &[ValId], ins: &mut FxHashMap<ValId, Option<Vec<ValId>>>| {
                for (j, p) in f.blocks.get(t).map(|b| b.params.as_slice()).unwrap_or(&[]).iter().enumerate() {
                    let e = ins.entry(*p).or_insert_with(|| Some(Vec::new()));
                    match (e.as_mut(), xs.get(j)) {
                        (Some(v), Some(x)) => v.push(*x),
                        _ => *e = None,
                    }
                }
            };
            for b in &f.blocks {
                for i in &b.insts {
                    if let mir::Exc::To(t, _) = &i.exc {
                        edge(*t as usize, &[], &mut ins);
                    }
                }
                match &b.term {
                    Term::Jump(t, xs) => edge(*t as usize, xs, &mut ins),
                    Term::Branch(_, t, xs, e, ys) => {
                        edge(*t as usize, xs, &mut ins);
                        edge(*e as usize, ys, &mut ins);
                    }
                    Term::Throw(_, mir::Exc::To(t, _), _) => edge(*t as usize, &[], &mut ins),
                    _ => {}
                }
            }
            fn of(c: ValId, fi: u32, def: &FxHashMap<ValId, &Op>, ins: &FxHashMap<ValId, Option<Vec<ValId>>>, fidx: &FxHashMap<DeclId, u32>, env: &FxHashMap<(u32, u32), u32>, undef: &FxHashSet<(u32, u32)>, depth: u32) -> Option<u32> {
                match def.get(&c) {
                    Some(Op::MakeClosure(d, _) | Op::FuncObj(d)) => fidx.get(d).copied(),
                    Some(Op::EnvVal(k)) => env.get(&(fi, *k)).copied(),
                    Some(_) => None,
                    None if depth < 4 => {
                        let mut out = None;
                        for &x in ins.get(&c)?.as_ref()? {
                            if let Some(Op::Param(p)) = def.get(&x)
                                && undef.contains(&(fi, *p))
                            {
                                continue;
                            }
                            let g = of(x, fi, def, ins, fidx, env, undef, depth + 1)?;
                            if out.is_some_and(|o| o != g) {
                                return None;
                            }
                            out = Some(g);
                        }
                        out
                    }
                    None => None,
                }
            }
            let mut out = FxHashMap::default();
            for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
                if let Op::Call(c, _, _) = &i.op
                    && let Some(g) = of(*c, fi as u32, &def, &ins, fidx, &env, &undef, 0)
                {
                    out.insert(*c, g);
                }
            }
            out
        })
        .collect()
}

/// The read-only parameters of every function of the program (None: not read-only), with the keys read of each
/// (`ANY` / `NAT_*` entries as above). TSN_V2_OPT=-roparam: none.
pub(super) fn ro_program_full(
    funcs: &[mir::Func],
    fidx: &FxHashMap<DeclId, u32>,
    rets: &[Option<u32>],
    opts: Opts,
) -> (Vec<Vec<Option<Vec<String>>>>, Vec<Alias>, Vec<Vec<bool>>) {
    if !opts.roparam {
        let ro: Vec<Vec<Option<Vec<String>>>> = funcs.iter().map(|f| vec![None; (f.nparams + f.ncaptures) as usize]).collect();
        let tonly = test_only(funcs, fidx, &ro, rets);
        return (ro, vec![Alias::default(); funcs.len()], tonly);
    }
    // (does the program name Symbol.hasInstance anywhere: else `x instanceof C` runs no code of the program with x)
    let hasinst = funcs.par_iter().any(|f| {
        f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| match &i.op {
            Op::GetProp(_, k) | Op::SetProp(_, k, _) | Op::CallMethod(_, k, _, _) => k.contains("hasInstance"),
            Op::Const(mir::Const::Str(k)) => k.contains("hasInstance"),
            _ => false,
        })
    });
    let sc = static_callees(funcs, fidx);
    // (twice: the second time a computed-key read whose result the first summaries show only tested is `ANY_T`)
    let (u1, a1): (Vec<_>, Vec<_>) = funcs.par_iter().enumerate().map(|(fi, f)| uses(f, fidx, funcs, rets, fi, hasinst, &sc[fi], None)).unzip();
    let (ro1, _) = ro_fix((u1, a1));
    let tonly1 = test_only_with_sc(funcs, fidx, &ro1, rets, &sc);
    let (u2, a2): (Vec<_>, Vec<_>) = funcs.par_iter().enumerate().map(|(fi, f)| uses(f, fidx, funcs, rets, fi, hasinst, &sc[fi], tonly1.get(fi))).unzip();
    let (ro2, alias2) = ro_fix((u2, a2));
    let tonly2 = test_only_with_sc(funcs, fidx, &ro2, rets, &sc);
    (ro2, alias2, tonly2)
}

pub(super) fn ro_program(funcs: &[mir::Func], fidx: &FxHashMap<DeclId, u32>, opts: Opts) -> (Vec<Vec<Option<Vec<String>>>>, Vec<Alias>) {
    if !opts.roparam {
        return (funcs.iter().map(|f| vec![None; (f.nparams + f.ncaptures) as usize]).collect(), vec![Alias::default(); funcs.len()]);
    }
    let rets = ret_params(funcs);
    let hasinst = funcs.par_iter().any(|f| {
        f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| match &i.op {
            Op::GetProp(_, k) | Op::SetProp(_, k, _) | Op::CallMethod(_, k, _, _) => k.contains("hasInstance"),
            Op::Const(mir::Const::Str(k)) => k.contains("hasInstance"),
            _ => false,
        })
    });
    let sc = static_callees(funcs, fidx);
    let (u1, a1): (Vec<_>, Vec<_>) = funcs.par_iter().enumerate().map(|(fi, f)| uses(f, fidx, funcs, &rets, fi, hasinst, &sc[fi], None)).unzip();
    let (ro1, _) = ro_fix((u1, a1));
    let tonly = test_only_with_sc(funcs, fidx, &ro1, &rets, &sc);
    let (u2, a2): (Vec<_>, Vec<_>) = funcs.par_iter().enumerate().map(|(fi, f)| uses(f, fidx, funcs, &rets, fi, hasinst, &sc[fi], tonly.get(fi))).unzip();
    ro_fix((u2, a2))
}

/// The greatest fixpoint of the summaries over the direct calls.
fn ro_fix((mut u, alias): (Vec<Vec<Use>>, Vec<Alias>)) -> (Vec<Vec<Option<Vec<String>>>>, Vec<Alias>) {
    // greatest fixpoint: a parameter passed to one that is not read-only is not either; keys flow from callee to caller
    loop {
        let mut changed = false;
        for fi in 0..u.len() {
            for i in 0..u[fi].len() {
                if !u[fi][i].ok || u[fi][i].calls.is_empty() {
                    continue;
                }
                let calls = u[fi][i].calls.clone();
                let mut keys = Vec::new();
                let mut ok = true;
                for (g, j) in calls {
                    match u[g as usize].get(j as usize) {
                        Some(c) if c.ok => keys.extend(c.keys.iter().cloned()),
                        _ => ok = false,
                    }
                }
                if !ok {
                    u[fi][i].ok = false;
                    changed = true;
                    continue;
                }
                for k in keys {
                    if !u[fi][i].keys.contains(&k) {
                        u[fi][i].keys.push(k);
                        changed = true;
                    }
                }
            }
        }
        if !changed {
            break;
        }
    }
    (u.into_iter().map(|ps| ps.into_iter().map(|p| p.ok.then_some(p.keys)).collect()).collect(), alias)
}

/// Per function, the values whose every use is a test that neither converts nor stores them: truthiness, nullish, `!`,
/// `typeof`, `===` / `!==`, `==` / `!=` against null or undefined, a branch condition, or an argument of a direct call to
/// a read-only parameter that reads no key (`ro`: only tests) whose result is itself only tested or unused when that
/// parameter is what the callee returns (`rets`). Such a value goes nowhere, so an object it may be need not be taken as
/// reaching unknown code (predict.rs `get_elem`: a computed-key read leaks nothing when its result is only tested).
pub(super) fn test_only(funcs: &[mir::Func], fidx: &FxHashMap<DeclId, u32>, ro: &[Vec<Option<Vec<String>>>], rets: &[Option<u32>]) -> Vec<Vec<bool>> {
    let sc = static_callees(funcs, fidx);
    test_only_with_sc(funcs, fidx, ro, rets, &sc)
}

fn test_only_with_sc(
    funcs: &[mir::Func],
    fidx: &FxHashMap<DeclId, u32>,
    ro: &[Vec<Option<Vec<String>>>],
    rets: &[Option<u32>],
    sc: &[FxHashMap<ValId, u32>],
) -> Vec<Vec<bool>> {
    let tests_only = |g: u32, j: usize| ro.get(g as usize).and_then(|r| r.get(j)).is_some_and(|k| k.as_ref().is_some_and(|ks| ks.iter().all(|k| k.starts_with('\0') && k != ANY && k != ANY_T)));
    funcs
        .par_iter()
        .enumerate()
        .map(|(fi, f)| {
            let n = f.tys.len();
            let mut nullish = vec![false; n];
            let mut used = vec![false; n];
            for b in &f.blocks {
                for i in &b.insts {
                    if let Op::Const(mir::Const::Null | mir::Const::Undef) = i.op
                        && let Some(x) = nullish.get_mut(i.dst as usize)
                    {
                        *x = true;
                    }
                    for_each_operand(&i.op, |x| {
                        if let Some(u) = used.get_mut(x as usize) {
                            *u = true;
                        }
                    });
                }
            }
            let isn = |x: &ValId| nullish.get(*x as usize).copied().unwrap_or(false);
            // (greatest fixpoint: a call's argument is only tested when the call's result is, or unused)
            let mut ok = vec![true; n];
            loop {
                let before = ok.clone();
                let mut bad = vec![false; n];
                let mut mark = |x: &ValId| {
                    if let Some(u) = bad.get_mut(*x as usize) {
                        *u = true;
                    }
                };
                for b in &f.blocks {
                    for i in &b.insts {
                        match &i.op {
                            Op::Truthy(_) | Op::IsNullish(_) | Op::Unary(UnOp::Not | UnOp::Typeof, _) | Op::Bin(BinOp::StrictEq | BinOp::StrictNe, _, _) => {}
                            Op::Bin(BinOp::LooseEq | BinOp::LooseNe, a, c) if isn(a) || isn(c) => {}
                            // (a call of a function `static_callees` knows: as a direct call, the callee and `this` used)
                            Op::Call(c, t, args) if sc[fi].contains_key(c) && !args.contains(c) => {
                                mark(c);
                                mark(t);
                                let g = sc[fi][c];
                                let cf = &funcs[g as usize];
                                let nfixed = if cf.rest { cf.nparams.saturating_sub(1) } else { cf.nparams } as usize;
                                let res_quiet = !used.get(i.dst as usize).copied().unwrap_or(true) || before.get(i.dst as usize).copied().unwrap_or(false);
                                for (j, x) in args.iter().enumerate() {
                                    let fine = j >= nfixed && !cf.rest || j < nfixed && tests_only(g, j) && (rets[g as usize] != Some(j as u32) || res_quiet);
                                    if !fine {
                                        mark(x);
                                    }
                                }
                            }
                            Op::CallDirect(d, args) if fidx.get(d).is_some() => {
                                let g = fidx[d];
                                let cf = &funcs[g as usize];
                                let nfixed = if cf.rest { cf.nparams.saturating_sub(1) } else { cf.nparams } as usize;
                                let res_quiet = !used.get(i.dst as usize).copied().unwrap_or(true) || before.get(i.dst as usize).copied().unwrap_or(false);
                                for (j, x) in args.iter().enumerate() {
                                    // (an argument past the parameters of a function without a rest one, so without
                                    // `arguments` (hir_args.rs): nothing receives it)
                                    let fine = j >= nfixed && !cf.rest || j < nfixed && tests_only(g, j) && (rets[g as usize] != Some(j as u32) || res_quiet);
                                    if !fine {
                                        mark(x);
                                    }
                                }
                            }
                            op => operands(op).iter().for_each(&mut mark),
                        }
                        if let mir::Exc::To(_, a) = &i.exc {
                            a.iter().for_each(&mut mark);
                        }
                    }
                    match &b.term {
                        Term::Jump(_, a) => a.iter().for_each(&mut mark),
                        Term::Branch(_, _, ta, _, ea) => ta.iter().chain(ea.iter()).for_each(&mut mark),
                        Term::Return(x) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } => mark(x),
                        Term::Throw(x, e, _) => {
                            mark(x);
                            if let mir::Exc::To(_, a) = e {
                                a.iter().for_each(&mut mark);
                            }
                        }
                        Term::Unreachable => {}
                    }
                }
                ok = bad.iter().map(|b| !b).collect();
                if ok == before {
                    break;
                }
            }
            ok
        })
        .collect()
}

impl G<'_> {
    /// The own keys of object literal site `s` (all data properties), for the read-only rule: a literal with a shape, or
    /// one the runtime builds key by key (`{}`, > 32 keys); not a class's (or constructor function's) prototype or instance (their
    /// keys come from a chain of prototypes the rule does not look at)
    pub(super) fn ro_lit(&self, s: u32) -> Option<&Vec<String>> {
        match &self.sites[s as usize] {
            SiteKind::Obj(Some(_), lk) => Some(lk),
            SiteKind::Obj(None, lk) if !self.cls.proto_class.contains_key(&s) && !self.cls.fproto.contains_key(&s) && !self.cls.inst.contains(&s) && !self.cls.finst.contains_key(&s) => Some(lk),
            _ => None,
        }
    }
    /// Value `v` of function `fi` is only tested (`test_only`): when it becomes Top (a computed-key read of a parameter that
    /// went Top, after it held the elements of the arrays passed in) the objects it held go nowhere: they need not escape
    /// (predict.rs, as for a Top value nothing reads). noble-curves' `aarray(points, ..)`: `inner(item[i], ..)` with the
    /// default `inner = () => {}` made every point, and Fp with them, escape once a Top array reached `item`.
    pub(super) fn tested_value(&self, fi: u32, v: ValId) -> bool {
        self.tonly.get(fi as usize).and_then(|t| t.get(v as usize)).copied().unwrap_or(false)
    }

    /// Array site `s` may stay out of Top at a read-only parameter whose summary is `keys`: the only key read by name is
    /// `length` (an own data property of every array: a number), the rest computed-key reads (`ANY`, `ANY_T`) and the
    /// built-ins of `NAT_*`. Its elements leak only for an `ANY` read (`ANY_T`: the value read is only tested).
    pub(super) fn ro_arr(&self, s: u32, keys: &[String]) -> bool {
        matches!(self.sites[s as usize], SiteKind::Arr) && !self.esc[s as usize] && keys.iter().all(|k| k.starts_with('\0') || k == "length")
    }
    /// Class instance site `s` may stay out of Top at a read-only parameter whose summary is `keys`: every key the
    /// function reads by name is one the instance certainly has as its own (a field every constructor of its classes
    /// assigns: a data property, found before the prototypes, so no accessor of theirs runs), it reads none by a computed
    /// key, and the instance has no accessor of its own. What its fields hold escapes (`leak_contents`), as a literal's.
    pub(super) fn ro_inst(&mut self, s: u32, keys: &[String]) -> bool {
        if self.esc[s as usize] || !self.cls.inst.contains(&s) || keys.iter().any(|k| k == ANY) || self.cls.accessor_keys.get(&s).is_some_and(|a| !a.is_empty()) {
            return false;
        }
        if keys.iter().any(|k| k == ANY_T) && !self.inst_read_quiet(s) {
            return false;
        }
        let own = super::class::certain_keys(self, s);
        keys.iter().filter(|k| !k.starts_with('\0')).all(|k| own.contains(k))
    }
    /// A store of a key site `s` lacks (`unseal`). `data`: it creates an own data property (a named key other than
    /// `__proto__`, a number key; an inherited setter is the caller's): no accessor that a read of a leaked site
    /// (`leak_contents`, `leak_inst`) could run comes with it, and what it stores escapes (the site's nodes are leaked), so
    /// the site does not escape for it.
    pub(super) fn unseal_store(&mut self, s: u32, data: bool) {
        if data && self.leak[s as usize] && !self.esc[s as usize] && !self.unsealed[s as usize] {
            self.unsealed[s as usize] = true;
            self.grew += 1;
            if self.copied_to.contains_key(&s) {
                self.copy_lost(s); // (predict_copy.rs)
            }
            return;
        }
        self.unseal(s);
    }
    /// A read of object site `s` at a number key (`o[i]`, i a number): an own property whose name is a number's string
    /// (`NK::Elem`, `NK::Dyn`, a field so named) or one up its prototype chain, which is constructor functions'
    /// prototype sites and object literals up to Object.prototype (undefined there unless the program wrote a number key to
    /// an unknown object). None: unknown (an escaped site, an unmodeled prototype, accessors Object.prototype may have).
    /// No accessor runs: the sites have none unless they escaped. Nothing else of the object is handed out, so it does not
    /// leak.
    pub(super) fn num_read(&mut self, s: u32, depth: u32) -> Option<AV> {
        if depth > 8 || self.esc[s as usize] || !matches!(self.sites[s as usize], SiteKind::Obj(..)) {
            return None;
        }
        let (protos, objp) = class::plain_protos(self, s)?;
        if protos.top {
            return None;
        }
        let mut r = self.read(NK::Elem(s));
        let d = self.read(NK::Dyn(s));
        r.join(&d);
        // (its fields a number's string names)
        while self.num_keys.0 < self.keys.len() {
            let ki = self.num_keys.0;
            if super::inh::num_text(&self.keys[ki]) {
                self.num_keys.1.push(ki as u32);
            }
            self.num_keys.0 += 1;
        }
        for ki in self.num_keys.1.clone() {
            if self.nid.contains_key(&NK::Field(s, ki)) {
                let x = self.read(NK::Field(s, ki));
                r.join(&x);
            }
        }
        for p in protos.objs {
            let x = self.num_read(p, depth + 1)?;
            r.join(&x);
        }
        if objp {
            if !self.read(NK::Inh(INH_ALL)).is_empty() || !self.read(NK::Inh(INH_ACC)).is_empty() {
                return None;
            }
            let x = if self.read(NK::Inh(INH_NUM)).is_empty() { AV::prim(P_UNDEF) } else { AV::top() };
            r.join(&x);
        }
        Some(r)
    }
    /// A new field node of site `s` named by a number's string: the number-key reads of `s` (`num_read`, readers of its
    /// `NK::Elem`) run again to read it.
    pub(super) fn num_field_made(&mut self, k: NK) {
        if let NK::Field(s, ki) = k
            && super::inh::num_text(&self.keys[ki as usize])
            && let Some(&e) = self.nid.get(&NK::Elem(s))
        {
            for r in self.readers[e as usize].clone() {
                self.enqueue(r);
            }
        }
    }
    /// `leak_contents` of class instance site `s`: what its own properties hold escapes, now and later; its
    /// [[Prototype]] (`NK::Meta`) does not (the function reads own fields only: `ro_inst`)
    pub(super) fn leak_inst(&mut self, s: u32) {
        if self.leak[s as usize] || self.esc[s as usize] {
            return;
        }
        self.leak[s as usize] = true;
        self.grew += 1;
        let metas: Vec<u32> = (0..=u8::MAX).filter_map(|m| self.nid.get(&NK::Meta(s, m)).copied()).collect();
        for n in self.site_nodes[s as usize].clone() {
            if !metas.contains(&n) {
                let v = self.nodes[n as usize].clone();
                self.escape(&v);
            }
        }
    }
    /// A computed-key read of class instance site `s` runs no code of the program: no accessor on its class chain (every
    /// prototype one the solve follows, never escaped) or on the instance, none Object.prototype may have. Its result, if
    /// only tested (`test_only`), then needs no escape of the instance.
    pub(super) fn inst_read_quiet(&mut self, s: u32) -> bool {
        if !self.cls.inst.contains(&s) || self.cls.accessor_keys.get(&s).is_some_and(|a| !a.is_empty()) {
            return false;
        }
        if !self.read(NK::Inh(INH_ALL)).is_empty() || !self.read(NK::Inh(INH_ACC)).is_empty() {
            return false;
        }
        let Some(&c0) = self.cls.class_of_inst.get(&s) else {
            return false;
        };
        for c0 in [c0] {
            let mut c = c0;
            for _ in 0..64 {
                let Some(&(ct, p)) = self.cls.class.get(&c) else { return false };
                if self.esc[p as usize] || self.cls.accessor_keys.get(&p).is_some_and(|a| !a.is_empty()) {
                    return false;
                }
                let Some(init) = self.cls.init.get(&ct) else { return false };
                if !init.derived {
                    break;
                }
                let par = self.read(NK::Meta(c, super::class::PARENT));
                if par.top || par.prim & !P_UNDEF != 0 || par.objs.len() != 1 || !self.cls.class.contains_key(&par.objs[0]) {
                    return false;
                }
                c = par.objs[0];
            }
        }
        true
    }
}

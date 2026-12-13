//! The probable target of a method call the solve knows nothing about: the function its name names, when the program gives
//! that name to exactly one function (a class method, a function in an object literal, `o.k = function`). Only a prediction:
//! LIR compares the method it loaded with that function at run time (IPred::ProtoDirect).
use super::*;
use crate::hir::MethodKind;
use crate::mir::ClassOp;

/// name → the only function the program gives it to, when its direct entry takes any arguments (V parameters; the result is
/// boxed, lir_opt.rs CallMD)
pub(super) fn by_name<'a>(g: &G<'a>, sigs: &[Sig], opts: Opts) -> FxHashMap<&'a str, u32> {
    if !opts.pic || !opts.calls {
        return FxHashMap::default();
    }
    let mut t: FxHashMap<&'a str, Option<u32>> = FxHashMap::default();
    // (TSN_V2_NAMES_OUT: per name, the functions given it and the writes of other values, for the CHA census)
    let diag = std::env::var("TSN_V2_NAMES_OUT").ok();
    let mut all: FxHashMap<&'a str, (FxHashSet<u32>, u32)> = FxHashMap::default();
    for f in g.funcs {
        let mut def: FxHashMap<ValId, &'a Op> = FxHashMap::default();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if matches!(i.op, Op::MakeClosure(..) | Op::FuncObj(_) | Op::Const(Const::Str(_))) {
                def.insert(i.dst, &i.op);
            }
        }
        let fun = |v: &ValId| match def.get(v) {
            Some(Op::MakeClosure(d, _) | Op::FuncObj(d)) => g.fidx.get(d).copied(),
            _ => None,
        };
        let mut add = |k: &'a str, x: Option<u32>| {
            if let Some(x) = x {
                t.entry(k).and_modify(|o| if *o != Some(x) { *o = None }).or_insert(Some(x));
            }
            if diag.is_some() {
                let e = all.entry(k).or_default();
                match x {
                    Some(x) => {
                        e.0.insert(x);
                    }
                    None => e.1 += 1,
                }
            }
        };
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::Class(ClassOp::DefineMethod { kind: MethodKind::Method, .. }, xs) => {
                    match (def.get(&xs[1]), fun(&xs[2])) {
                        (Some(Op::Const(Const::Str(k))), x) => add(k, x),
                        _ => add("<computed>", None),
                    }
                }
                Op::NewObj(ks, xs) => {
                    for (k, x) in ks.iter().zip(xs) {
                        add(k, fun(x));
                    }
                }
                Op::SetProp(_, k, x) => add(k, fun(x)),
                _ => {}
            }
        }
    }
    let ok = |x: u32| {
        let f = &g.funcs[x as usize];
        let s = &sigs[x as usize];
        if !g.fn_esc[x as usize] {
            "noesc"
        } else if f.rest {
            "rest"
        } else if is_gen(f) {
            "gen"
        } else if !matches!(f.kind, FnKind::Normal | FnKind::Arrow | FnKind::Method) {
            "kind"
        } else if g.lib.by_func.contains_key(&x) {
            "lib"
        } else if s.params.iter().any(|&r| r != Rep::V) {
            "sig"
        } else {
            "ok"
        }
    };
    if let Some(path) = diag {
        use std::io::Write;
        if let Ok(mut o) = std::fs::File::create(path) {
            let mut ks: Vec<_> = all.iter().collect();
            ks.sort_by_key(|(k, _)| **k);
            for (k, (fs, n)) in ks {
                let libs = fs.iter().filter(|&&x| g.lib.by_func.contains_key(&x)).count();
                let why = if fs.len() == 1 { ok(*fs.iter().next().unwrap()) } else { "" };
                let _ = writeln!(o, "{}\t{}\t{}\t{}\t{}", k.escape_debug(), fs.len(), libs, n, why);
            }
        }
    }
    t.into_iter()
        .filter_map(|(k, x)| x.map(|x| (k, x)))
        // an unknown receiver only holds functions that escaped (their parameters are Top: the generic signature); the built-ins
        // written in TypeScript (lib) are reached through objects the program may change, and their names are common
        .filter(|&(_, x)| {
            let f = &g.funcs[x as usize];
            let s = &sigs[x as usize];
            g.fn_esc[x as usize]
                && !f.rest
                && !is_gen(f)
                && matches!(f.kind, FnKind::Normal | FnKind::Arrow | FnKind::Method)
                && !g.lib.by_func.contains_key(&x)
                && s.params.iter().all(|&r| r == Rep::V)
                && (opts.cha || s.ret == Rep::V)
        })
        .collect()
}

/// Who holds a function under a name: a class's prototype (the class site), a class itself (static), an object literal
/// (function, value of its NewObj).
type Holder = (u8, u64);

/// name → every (holder, function) the program gives that name to in a class body or an object literal. For `co_named`.
fn by_holder<'a>(g: &G<'a>) -> FxHashMap<&'a str, Vec<(Holder, u32)>> {
    let mut t: FxHashMap<&'a str, Vec<(Holder, u32)>> = FxHashMap::default();
    for (fi, f) in g.funcs.iter().enumerate() {
        // (a class body or a literal in a function that never runs holds nothing)
        if reach::never_called(g, fi as u32) {
            continue;
        }
        let mut def: FxHashMap<ValId, &'a Op> = FxHashMap::default();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if matches!(i.op, Op::MakeClosure(..) | Op::FuncObj(_) | Op::Const(Const::Str(_))) {
                def.insert(i.dst, &i.op);
            }
        }
        let fun = |v: &ValId| match def.get(v) {
            Some(Op::MakeClosure(d, _) | Op::FuncObj(d)) => g.fidx.get(d).copied(),
            _ => None,
        };
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::Class(ClassOp::DefineMethod { kind: MethodKind::Method, .. }, xs) => {
                    let (Some(Op::Const(Const::Str(k))), Some(x)) = (def.get(&xs[1]), fun(&xs[2])) else { continue };
                    let h = match g.cls.static_def_at.get(&(fi as u32, i.dst)) {
                        Some(&c) => (1u8, c as u64),
                        None => match g.cls.method_class.get(&x) {
                            Some(&c) => (0u8, c as u64),
                            None => continue,
                        },
                    };
                    t.entry(k.as_str()).or_default().push((h, x));
                }
                Op::NewObj(ks, xs) => {
                    for (k, x) in ks.iter().zip(xs) {
                        if let Some(x) = fun(x) {
                            t.entry(k.as_str()).or_default().push(((2u8, (fi as u64) << 32 | i.dst as u64), x));
                        }
                    }
                }
                // (`o.k = function`: a holder of that one name)
                Op::SetProp(_, k, x) => {
                    if let Some(x) = fun(x) {
                        t.entry(k.as_str()).or_default().push(((3u8, (fi as u64) << 32 | i.dst as u64), x));
                    }
                }
                _ => {}
            }
        }
    }
    t
}

/// May an unknown receiver's method be called at the direct entry of function x (as `by_name`'s filter)?
pub(super) fn direct_ok(g: &G, sigs: &[Sig], opts: Opts, x: u32) -> bool {
    let f = &g.funcs[x as usize];
    let s = &sigs[x as usize];
    g.fn_esc[x as usize] && !f.rest && !is_gen(f) && matches!(f.kind, FnKind::Normal | FnKind::Arrow | FnKind::Method) && !g.lib.by_func.contains_key(&x) && s.params.iter().all(|&r| r == Rep::V) && (opts.cha || s.ret == Rep::V)
}

/// The probable targets of method calls on receivers the solve knows nothing about, by the names called together: when
/// exactly one holder (a class, an object literal) has a function under every name the program calls on one receiver
/// variable (names no holder has do not count), each call's target is probably that holder's function (IPred::ProtoDirect:
/// the loaded method is compared with it at run time). A receiver variable is a value, a parameter, a module variable, or
/// a captured variable with every closure that captures it (the functions of one factory share its names).
/// noble-curves `Fp.mul(a, b)`, `Fp.add`, `Fp.sub` in the point's `add` and `double`: `Fp` came out of an options object,
/// two holders have `mul`, `add` and `sub`; `Fp.sqr`, `Fp.eql`, `Fp.inv` in the factory's other functions leave one class.
/// (function, call's value) → the function (callable at its direct entry when `direct_ok`).
pub(super) fn co_named(g: &G, opts: Opts) -> FxHashMap<(u32, ValId), u32> {
    let mut out: FxHashMap<(u32, ValId), u32> = FxHashMap::default();
    if !opts.pic || !opts.calls || !opts.cha || !conames_on() {
        return out;
    }
    let held = by_holder(g);
    if held.is_empty() {
        return out;
    }
    #[derive(PartialEq, Eq, Hash, Clone, Copy, Debug)]
    enum Var {
        Val(u32, ValId),
        Env(u32, u32),
        Param(u32, u32),
        Mod(DeclId),
    }
    let var = |fi: u32, def: &FxHashMap<ValId, &Op>, v: ValId| match def.get(&v) {
        Some(Op::EnvVal(n)) => Var::Env(fi, *n),
        Some(Op::Param(n)) => Var::Param(fi, *n),
        Some(Op::LoadModVar(d)) => Var::Mod(*d),
        _ => Var::Val(fi, v),
    };
    // a captured variable is the variable the closure was made with (union-find over the variables)
    let mut up: FxHashMap<Var, Var> = FxHashMap::default();
    fn root(up: &mut FxHashMap<Var, Var>, mut x: Var) -> Var {
        while let Some(&p) = up.get(&x) {
            if p == x {
                break;
            }
            x = p;
        }
        x
    }
    let mut calls: Vec<(Var, u32, ValId, &str)> = Vec::new();
    // (call → its argument count)
    let mut argc: FxHashMap<(u32, ValId), usize> = FxHashMap::default();
    for (fi, f) in g.funcs.iter().enumerate() {
        let fi = fi as u32;
        let def: FxHashMap<ValId, &Op> = f.blocks.iter().flat_map(|b| b.insts.iter()).map(|i| (i.dst, &i.op)).collect();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::MakeClosure(d, cs) => {
                    let Some(&t) = g.fidx.get(d) else { continue };
                    for (k, c) in cs.iter().enumerate() {
                        let a = root(&mut up, Var::Env(t, k as u32));
                        let b = root(&mut up, var(fi, &def, *c));
                        if a != b {
                            up.insert(a, b);
                        }
                    }
                }
                Op::CallMethod(o, k, args, _) if g.vals[fi as usize].get(*o as usize).is_some_and(|a| a.top) => {
                    calls.push((var(fi, &def, *o), fi, i.dst, k.as_str()));
                    argc.insert((fi, i.dst), args.len());
                }
                _ => {}
            }
        }
    }
    let mut by_var: FxHashMap<Var, Vec<(u32, ValId, &str)>> = FxHashMap::default();
    for (v, fi, d, k) in calls {
        by_var.entry(root(&mut up, v)).or_default().push((fi, d, k));
    }
    let why = std::env::var_os("TSN_V2_CONAMES_WHY").is_some();
    for (v, cs) in &by_var {
        let mut hs: Option<Vec<Holder>> = None;
        let mut seen: FxHashSet<&str> = FxHashSet::default();
        for &(_, _, k) in cs {
            let Some(c) = held.get(k) else { continue };
            if !seen.insert(k) {
                continue;
            }
            hs = Some(match hs {
                None => c.iter().map(|x| x.0).collect(),
                Some(h) => h.into_iter().filter(|x| c.iter().any(|y| y.0 == *x)).collect(),
            });
        }
        let Some(mut hs) = hs else { continue };
        hs.dedup();
        if why && seen.len() >= 2 {
            let mut ns: Vec<&str> = seen.iter().copied().collect();
            ns.sort();
            eprintln!("v2 co-named: {v:?}: {} calls, names {ns:?}, holders {hs:?}", cs.len());
        }
        // (one name alone: `by_name` when the program has one function of that name)
        if seen.len() < 2 || hs.len() != 1 {
            if std::env::var("TSN_V2_CONAMES_ARGC").is_ok_and(|v| v == "0") {
                continue;
            }
            // the names do not tell: the only function of that name that declares as many parameters as the call passes
            // (`p = p.add(q)` in a loop over points: the field's `add` and a polynomial's take two)
            for &(fi, d, k) in cs {
                let Some(c) = held.get(k) else { continue };
                let n = argc[&(fi, d)];
                let mut fs: Vec<u32> = c.iter().map(|x| x.1).filter(|&x| g.funcs[x as usize].nparams as usize == n).collect();
                fs.sort_unstable();
                fs.dedup();
                if c.len() > 1 && fs.len() == 1 {
                    out.insert((fi, d), fs[0]);
                }
            }
            continue;
        }
        for &(fi, d, k) in cs {
            let Some(c) = held.get(k) else { continue };
            let mut it = c.iter().filter(|x| x.0 == hs[0]);
            // (a literal that gives the key twice: the last one stays; not predicted)
            if let (Some((_, x)), None) = (it.next(), it.next()) {
                out.insert((fi, d), *x);
            }
        }
    }
    out
}

/// `TSN_V2_CONAMES=1`: targets guessed from the names called together or the argument count, and the method load of a call
/// with a predicted target inline in the functions a loop calls. Off by default: pi .text +477 KB (+0.54%, REPORT-v2big.md
/// "Method calls on an object of closures"), for noble-curves -6..9% (tsn/Bun 1.07 -> 0.98).
pub fn conames_on() -> bool {
    static X: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *X.get_or_init(|| std::env::var("TSN_V2_CONAMES").is_ok_and(|v| v == "1"))
}

/// (experiment) TSN_V2_CONAMES_SCOPE: 0 every function, 1 the functions a loop calls directly (loop_callees), 2 the functions a
/// loop may run (repeated); TSN_V2_CONAMES_HEAT=0: the guessed targets do not count for loop heat
pub fn conames_scope() -> u8 {
    static X: std::sync::OnceLock<u8> = std::sync::OnceLock::new();
    *X.get_or_init(|| std::env::var("TSN_V2_CONAMES_SCOPE").ok().and_then(|v| v.parse().ok()).unwrap_or(0))
}
pub fn conames_heat() -> bool {
    static X: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *X.get_or_init(|| !std::env::var("TSN_V2_CONAMES_HEAT").is_ok_and(|v| v == "0"))
}

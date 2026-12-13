//! Where the Top receivers come from (`TSN_V2_STATS=guards`, 2026-12-08): for every generic
//! operation of the program whose receiver / callee / operand is Top, the value is followed back through its definitions
//! (property reads of a Top object, calls on a Top receiver, block parameters, module variables through their stores,
//! direct callees through their returns) to the first definition that makes Top out of something that was not: the root.
//! Diagnostics only.
use super::*;

#[derive(Clone, Copy)]
enum Def {
    Inst(u32, u32),
    BlockParam(u32, u32),
}

struct FInfo {
    def: FxHashMap<ValId, Def>,
    /// block → the argument lists of its incoming edges (jumps, branches, exception edges)
    incoming: Vec<Vec<Vec<ValId>>>,
    rets: Vec<ValId>,
}

struct Roots<'a, 'g> {
    g: &'a G<'g>,
    info: FxHashMap<u32, FInfo>,
    memo: FxHashMap<(u32, ValId), String>,
    on_stack: FxHashSet<(u32, ValId)>,
    mod_stores: FxHashMap<DeclId, Vec<(u32, ValId)>>,
    site_fn: FxHashMap<u32, u32>,
}

pub(super) fn fname(g: &G, fi: u32) -> String {
    let f = &g.funcs[fi as usize];
    let n = if f.name.is_empty() { "<anonymous>" } else { f.name.as_str() };
    match f.locs.first() {
        Some(l) => {
            let url = l.url.rsplit("/node_modules/").next().unwrap_or(&l.url);
            let url = url.strip_prefix("tsn:/lib/").unwrap_or(url);
            format!("{n} ({url}:{})", l.line)
        }
        None => n.to_string(),
    }
}

fn op_name(op: &Op) -> String {
    let s = format!("{op:?}");
    s.split(|c: char| c == '(' || c == ' ' || c == '{').next().unwrap_or("").to_string()
}

impl<'a, 'g> Roots<'a, 'g> {
    fn info(&mut self, fi: u32) -> &FInfo {
        let g = self.g;
        self.info.entry(fi).or_insert_with(|| {
            let f = &g.funcs[fi as usize];
            let mut def = FxHashMap::default();
            let mut incoming = vec![Vec::new(); f.blocks.len()];
            let mut rets = Vec::new();
            for (bi, b) in f.blocks.iter().enumerate() {
                for (pi, &p) in b.params.iter().enumerate() {
                    def.insert(p, Def::BlockParam(bi as u32, pi as u32));
                }
                for (ii, i) in b.insts.iter().enumerate() {
                    def.insert(i.dst, Def::Inst(bi as u32, ii as u32));
                    if let mir::Exc::To(t, args) = &i.exc {
                        incoming[*t as usize].push(args.clone());
                    }
                }
                match &b.term {
                    Term::Jump(t, a) => incoming[*t as usize].push(a.clone()),
                    Term::Branch(_, t, ta, e, ea) => {
                        incoming[*t as usize].push(ta.clone());
                        incoming[*e as usize].push(ea.clone());
                    }
                    Term::Return(v) => rets.push(*v),
                    _ => {}
                }
            }
            FInfo { def, incoming, rets }
        })
    }
    fn av(&self, fi: u32, v: ValId) -> AV {
        self.g.vals[fi as usize].get(v as usize).cloned().unwrap_or_default()
    }
    fn site_desc(&self, s: u32) -> String {
        let mut at = self.site_fn.get(&s).map(|&f| format!(" in {}", fname(self.g, f))).unwrap_or_default();
        if self.g.esc[s as usize]
            && let Some(why) = WHY.lock().unwrap().as_ref()
            && let Some(&w) = why.get(&s)
        {
            let (_, kind, what) = describe(self.g, why, w, &|_| false);
            at += &format!(" [escaped: {} in {}]", if what.is_empty() { kind } else { what }, fname(self.g, describe_place(self.g, why, w)));
        }
        match &self.g.sites[s as usize] {
            SiteKind::Obj(_, keys) => {
                let ks: Vec<&str> = keys.iter().take(3).map(|k| k.as_str()).collect();
                format!("object literal {{{}{}}}{at}", ks.join(","), if keys.len() > 3 { ",…" } else { "" })
            }
            SiteKind::Arr => format!("array literal{at}"),
            SiteKind::Closure(f) => format!("function {}", fname(self.g, *f)),
            SiteKind::Cell => format!("variable cell{at}"),
            SiteKind::Bound => format!("bound function{at}"),
            SiteKind::Weak(m) => format!("{}{at}", if *m { "WeakMap" } else { "WeakSet" }),
            SiteKind::ArrIter => format!("array iterator{at}"),
        }
    }
    /// the root of Top value `v` of function `fi`
    fn root(&mut self, fi: u32, v: ValId, depth: u32) -> String {
        if let Some(r) = self.memo.get(&(fi, v)) {
            return r.clone();
        }
        if depth > 24 || !self.on_stack.insert((fi, v)) {
            return "cycle / long chain".into();
        }
        let r = self.root_of(fi, v, depth);
        self.on_stack.remove(&(fi, v));
        self.memo.insert((fi, v), r.clone());
        r
    }
    fn first_top(&mut self, fi: u32, xs: &[ValId], depth: u32) -> Option<String> {
        let x = xs.iter().copied().find(|&x| self.av(fi, x).top)?;
        Some(self.root(fi, x, depth + 1))
    }
    fn root_of(&mut self, fi: u32, v: ValId, depth: u32) -> String {
        let g = self.g;
        let f = &g.funcs[fi as usize];
        let d = self.info(fi).def.get(&v).copied();
        let i = match d {
            None => return "no definition".into(),
            Some(Def::BlockParam(b, p)) => {
                let ins: Vec<ValId> = self.info(fi).incoming[b as usize].iter().filter_map(|a| a.get(p as usize).copied()).collect();
                return self.first_top(fi, &ins, depth).unwrap_or_else(|| "block parameter (no Top input)".into());
            }
            Some(Def::Inst(b, ii)) => &f.blocks[b as usize].insts[ii as usize],
        };
        let esc = |g: &G| if g.fn_esc[fi as usize] { "escaped function" } else { "function" };
        match &i.op {
            Op::Param(n) => format!("parameter {n} of {} {}", esc(g), fname(g, fi)),
            Op::This => format!("`this` of {} {}", esc(g), fname(g, fi)),
            Op::Global(n) => format!("global {n}"),
            Op::LoadModVar(dv) => {
                let st: Vec<(u32, ValId)> = self.mod_stores.get(dv).cloned().unwrap_or_default();
                for (fj, w) in st {
                    if self.av(fj, w).top {
                        return self.root(fj, w, depth + 1);
                    }
                }
                "module variable (no Top store)".into()
            }
            Op::GetProp(x, k) => {
                let a = self.av(fi, *x);
                if a.top {
                    return self.root(fi, *x, depth + 1);
                }
                match a.objs.iter().find(|&&s| g.esc[s as usize]) {
                    Some(&s) => format!("field of escaped {}", self.site_desc(s)),
                    None => format!("field .{k} holding Top (k-limit / Top stores)"),
                }
            }
            Op::GetElem(x, _) => {
                let a = self.av(fi, *x);
                if a.top {
                    return self.root(fi, *x, depth + 1);
                }
                match a.objs.iter().find(|&&s| g.esc[s as usize]) {
                    Some(&s) => format!("element of escaped {}", self.site_desc(s)),
                    None => "computed-key read (any key: Top)".into(),
                }
            }
            Op::CallMethod(o, m, _, _) => {
                if self.av(fi, *o).top {
                    return self.root(fi, *o, depth + 1);
                }
                let a = self.av(fi, *o);
                format!("result of .{m}() on a known receiver (prim {:#x}, {} sites)", a.prim, a.objs.len())
            }
            Op::CallMethodElem(o, _, _, _) => {
                if self.av(fi, *o).top {
                    return self.root(fi, *o, depth + 1);
                }
                "result of o[k]() on a known receiver".into()
            }
            Op::Call(c, _, _) => {
                let a = self.av(fi, *c);
                if a.top {
                    return self.root(fi, *c, depth + 1);
                }
                match a.objs.iter().find_map(|&s| if let SiteKind::Closure(fj) = g.sites[s as usize] { Some(fj) } else { None }) {
                    Some(fj) => self.ret_root(fj, depth),
                    None => "result of a call".into(),
                }
            }
            Op::CallDirect(dd, _) => match g.fidx.get(dd) {
                Some(&fj) => self.ret_root(fj, depth),
                None => "result of a direct call".into(),
            },
            Op::Construct(c, _, _, _) => {
                if self.av(fi, *c).top {
                    return self.root(fi, *c, depth + 1);
                }
                let this = g.nid.get(&NK::This(fi)).is_some_and(|&n| g.nodes[n as usize].top);
                let cl: Vec<String> = a_sites(g, &self.av(fi, *c));
                format!("result of new (not modeled; this Top {this}) {}", cl.join(" "))
            }
            Op::LoadCell(c) => {
                let a = self.av(fi, *c);
                match a.objs.first() {
                    Some(&s) if g.esc[s as usize] => format!("captured variable, escaped {}", self.site_desc(s)),
                    Some(&s) => format!("captured variable holding Top: {}", self.site_desc(s)),
                    None => "captured variable".into(),
                }
            }
            Op::Native(n, _) => format!("native {n}"),
            Op::Builtin(b, _) => format!("builtin {b:?}"),
            Op::Prim(p, _) => format!("prim {}", { let s = format!("{p:?}"); s.split('(').next().unwrap_or("").to_string() }),
            Op::Class(mir::ClassOp::BindThis | mir::ClassOp::CheckThis, xs) => self.first_top(fi, xs, depth).unwrap_or_else(|| "class op BindThis / CheckThis".into()),
            Op::Class(c, _) => format!("class op {}", { let s = format!("{c:?}"); s.split([' ', '(', '{']).next().unwrap_or("").to_string() }),
            op => format!("op {}", op_name(op)),
        }
    }
    /// a Top return value of `fj`: the root of the first Top `return`
    fn ret_root(&mut self, fj: u32, depth: u32) -> String {
        if self.g.fn_esc[fj as usize] && self.g.funcs[fj as usize].nparams > 0 {
            // (its Top results may come from its Top parameters: still follow its returns)
        }
        let rets = self.info(fj).rets.clone();
        self.first_top(fj, &rets, depth).unwrap_or_else(|| format!("return of {}", fname(self.g, fj)))
    }
}

/// The top `n` roots of the program's generic operations with a Top receiver / callee / operand, with the number of
/// operations downstream of each; then the same by kind of root.
pub(super) fn top_roots(g: &G, funcs: &FxHashMap<DeclId, FuncPred>, is_lib: &dyn Fn(&mir::Func) -> bool, n: usize) -> String {
    let mut mod_stores: FxHashMap<DeclId, Vec<(u32, ValId)>> = FxHashMap::default();
    for (fi, f) in g.funcs.iter().enumerate() {
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::StoreModVar(d, v) = &i.op {
                mod_stores.entry(*d).or_default().push((fi as u32, *v));
            }
        }
    }
    let site_fn: FxHashMap<u32, u32> = g.site_at.iter().map(|(&(f, _), &s)| (s, f)).collect();
    let mut r = Roots { g, info: FxHashMap::default(), memo: FxHashMap::default(), on_stack: FxHashSet::default(), mod_stores, site_fn };
    let mut count: FxHashMap<String, u64> = FxHashMap::default();
    let mut total = 0u64;
    for (fi, f) in g.funcs.iter().enumerate() {
        if !funcs.contains_key(&f.id) || is_lib(f) {
            continue;
        }
        let fi = fi as u32;
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            let xs: Vec<ValId> = match &i.op {
                Op::GetProp(o, _) | Op::SetProp(o, _, _) | Op::GetElem(o, _) | Op::SetElem(o, _, _) => vec![*o],
                Op::Call(c, _, _) | Op::Construct(c, _, _, _) => vec![*c],
                Op::CallMethod(o, _, _, _) | Op::CallMethodElem(o, _, _, _) => vec![*o],
                Op::Class(mir::ClassOp::DefineField, xs) => vec![xs[0]],
                Op::Bin(_, a, b) => vec![*a, *b],
                _ => continue,
            };
            if let Some(k) = r.first_top(fi, &xs, 0) {
                *count.entry(k).or_default() += 1;
                total += 1;
            }
        }
    }
    let mut v: Vec<(String, u64)> = count.into_iter().collect();
    v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    let mut s = format!("\nTop roots (program operations with a Top receiver / callee / operand: {total}; {} distinct roots)\n", v.len());
    for (k, c) in v.iter().take(n) {
        s += &format!("{c:>9}  {:>5.1}%  {k}\n", 100.0 * *c as f64 / total.max(1) as f64);
    }
    let mut kinds: FxHashMap<String, u64> = FxHashMap::default();
    for (k, c) in &v {
        let kind = k.split([' ', ':']).take(if k.starts_with("parameter") || k.starts_with("field") || k.starts_with("element") { 1 } else { 2 }).collect::<Vec<_>>().join(" ");
        let kind = if k.contains("escaped function") { format!("{kind} (escaped function)") } else { kind };
        *kinds.entry(kind).or_default() += c;
    }
    let mut kv: Vec<(String, u64)> = kinds.into_iter().collect();
    kv.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    s += "by kind:\n";
    for (k, c) in kv.iter().take(n) {
        s += &format!("{c:>9}  {:>5.1}%  {k}\n", 100.0 * *c as f64 / total.max(1) as f64);
    }
    s
}

/// The instruction that made a site escape (TSN_V2_STATS=guards): site → (function, value).
static WHY: std::sync::Mutex<Option<FxHashMap<u32, (u32, ValId)>>> = std::sync::Mutex::new(None);
fn why_on() -> bool {
    static ON: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *ON.get_or_init(|| std::env::var("TSN_V2_STATS").is_ok_and(|v| v == "guards"))
}
pub(super) fn note_escape(s: u32, f: u32, v: ValId) {
    if why_on() {
        WHY.lock().unwrap().get_or_insert_with(FxHashMap::default).entry(s).or_insert((f, v));
    }
}

/// Why the program's functions escape: the instruction that first let each escaped function (or something it is reachable
/// from) reach unknown code, by kind and by instruction.
pub(super) fn why_escaped(g: &G, funcs: &FxHashMap<DeclId, FuncPred>, is_lib: &dyn Fn(&mir::Func) -> bool, n: usize) -> String {
    let why = WHY.lock().unwrap();
    let Some(why) = why.as_ref() else { return String::new() };
    let mut total = 0u64;
    let mut esc = 0u64;
    let mut kinds: FxHashMap<String, u64> = FxHashMap::default();
    let mut at: FxHashMap<String, u64> = FxHashMap::default();
    let mut by_fn: FxHashMap<u32, (u32, ValId)> = FxHashMap::default();
    for (s, k) in g.sites.iter().enumerate() {
        if let SiteKind::Closure(f) = k
            && g.esc[s]
            && let Some(w) = why.get(&(s as u32))
        {
            by_fn.entry(*f).or_insert(*w);
        }
    }
    for (fi, f) in g.funcs.iter().enumerate() {
        if !funcs.contains_key(&f.id) || is_lib(f) {
            continue;
        }
        total += 1;
        if !g.fn_esc[fi] {
            continue;
        }
        esc += 1;
        let Some(&(mut wf, wv)) = by_fn.get(&(fi as u32)) else {
            *kinds.entry("(no closure site)".into()).or_default() += 1;
            continue;
        };
        let (lib, kind, what) = describe(g, why, (wf, wv), is_lib);
        wf = describe_place(g, why, (wf, wv));
        *kinds.entry(format!("{lib}{kind}")).or_default() += 1;
        *at.entry(format!("{lib}{} {what} in {}", if what.is_empty() { kind.as_str() } else { "" }, fname(g, wf))).or_default() += 1;
        if std::env::var_os("TSN_V2_ESC_LIST").is_some() {
            eprintln!("escaped: {} <- {lib}{} {what} in {}", fname(g, fi as u32), if what.is_empty() { kind.as_str() } else { "" }, fname(g, wf));
        }
    }
    let mut s = format!("\nEscaped functions of the program: {esc} of {total}; by what first let them reach unknown code:\n");
    let mut v: Vec<(String, u64)> = kinds.into_iter().collect();
    v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    for (k, c) in v.iter().take(n) {
        s += &format!("{c:>9}  {:>5.1}%  {k}\n", 100.0 * *c as f64 / esc.max(1) as f64);
    }
    s += "by place:\n";
    let mut v: Vec<(String, u64)> = at.into_iter().collect();
    v.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(&b.0)));
    for (k, c) in v.iter().take(n) {
        s += &format!("{c:>9}  {:>5.1}%  {k}\n", 100.0 * *c as f64 / esc.max(1) as f64);
    }
    s
}

/// the classes a construct's callee may be, and what its model says about each
fn a_sites(g: &G, a: &AV) -> Vec<String> {
    a.objs
        .iter()
        .map(|&s| match g.cls.class.get(&s) {
            Some(&(ct, _)) => {
                let ret = class::Rd::rd(&mut class::Peek(g), NK::Ret(ct));
                format!("{} (new.target {}, returns {:?})", fname(g, ct), g.cls.init.get(&ct).is_some_and(|i| i.nt_ok), (ret.top, ret.objs))
            }
            None => "not a class".into(),
        })
        .collect()
}

/// The instruction to blame for an escape at `(wf, wv)`: when it stored into something that had escaped already, why that had.
fn blame(g: &G, why: &FxHashMap<u32, (u32, ValId)>, (mut wf, mut wv): (u32, ValId)) -> (u32, ValId) {
    for _ in 0..8 {
        let Some(i) = g.funcs[wf as usize].blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == wv) else { break };
        let t = match &i.op {
            Op::Class(_, xs) if !xs.is_empty() => xs[0],
            Op::SetProp(o, ..) | Op::SetElem(o, ..) | Op::StoreCell(o, _) => *o,
            Op::NewObj(..) | Op::NewArr(..) | Op::NewCell(..) => i.dst,
            Op::CallMethod(o, k, _, _) if k == "push" => *o,
            _ => break,
        };
        let a = g.vals[wf as usize].get(t as usize).cloned().unwrap_or_default();
        match a.objs.iter().filter(|s| g.esc[**s as usize]).find_map(|s| why.get(s)) {
            Some(&x) if x != (wf, wv) => (wf, wv) = x,
            _ => break,
        }
    }
    (wf, wv)
}
fn describe_place(g: &G, why: &FxHashMap<u32, (u32, ValId)>, w: (u32, ValId)) -> u32 {
    blame(g, why, w).0
}
/// An escape in words: whether lib code did it, the kind of operation, the operation.
fn describe(g: &G, why: &FxHashMap<u32, (u32, ValId)>, w: (u32, ValId), is_lib: &dyn Fn(&mir::Func) -> bool) -> (&'static str, String, String) {
    let (wf, wv) = blame(g, why, w);
    let w = &g.funcs[wf as usize];
    let lib = if is_lib(w) { "lib: " } else { "" };
    let i = w.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == wv);
    let av = |x: ValId| g.vals[wf as usize].get(x as usize).cloned().unwrap_or_default();
    let recv = |x: ValId| -> String {
        if let Some(Op::Global(n)) = w.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == x).map(|i| &i.op) {
            return format!("the global {n:?}");
        }
        let a = av(x);
        if a.top { "Top".into() } else if a.objs.is_empty() { "a primitive".into() } else { a.objs.iter().take(1).map(|&s| match &g.sites[s as usize] { SiteKind::Arr => "a known array".to_string(), SiteKind::Closure(_) => "a known function".into(), SiteKind::Obj(..) => "a known object".into(), SiteKind::Cell => "a cell".into(), SiteKind::Bound => "a bound function".into(), SiteKind::Weak(_) => "a weak collection".into(), SiteKind::ArrIter => "an array iterator".into() }).collect() }
    };
    let (kind, what) = match i.map(|i| &i.op) {
        Some(Op::CallMethod(o, k, _, _)) => (format!("argument / receiver of a method call on {}", recv(*o)), format!(".{k}() on {}", recv(*o))),
        Some(Op::Call(c, _, _)) => (format!("argument of a call of {}", recv(*c)), format!("call of {}", recv(*c))),
        Some(Op::Construct(c, _, _, _)) => (format!("[[Construct]] of {}", recv(*c)), format!("new on {}", recv(*c))),
        Some(Op::SetProp(o, k, _)) => (format!("stored in a property of {}", recv(*o)), format!(".{k} = on {}", recv(*o))),
        Some(Op::SetElem(o, _, _)) => (format!("stored in an element of {}", recv(*o)), String::new()),
        Some(Op::GetElem(o, _)) => (format!("computed-key read of {}", recv(*o)), String::new()),
        Some(Op::GetProp(o, k)) => (format!("property read of {}", recv(*o)), format!(".{k}")),
        Some(Op::Bin(op, _, _)) => (format!("operand of {op:?}"), String::new()),
        Some(Op::Prim(p, _)) => { let t = format!("{p:?}"); let t = t.split('(').next().unwrap_or("").to_string(); (format!("prim {t}"), String::new()) }
        Some(Op::Class(c, _)) => { let t = format!("{c:?}"); let t = t.split([' ', '(', '{']).next().unwrap_or("").to_string(); (format!("class op {t}"), String::new()) }
        Some(Op::Native(nm, _)) => (format!("argument of the native {nm}"), String::new()),
        Some(op) => (format!("op {}", op_name(op)), String::new()),
        None => ("returned, thrown or merged past the k-limit".into(), String::new()),
    };
    (lib, kind, what)
}

/// TSN_V2_TOPDBG=<function name or key>: print where the return value / a parameter / `this` of a function so named, or a
/// field so named, first becomes Top (what flowed in, at which instruction)
pub(super) fn top_debug(g: &G, k: NK, v: &AV) {
    static W: std::sync::OnceLock<Option<String>> = std::sync::OnceLock::new();
    let Some(w) = W.get_or_init(|| std::env::var("TSN_V2_TOPDBG").ok()) else { return };
    // (`@f`: every node that becomes Top while f is evaluated)
    let hit = w.split(',').any(|w| match k {
        _ if w.strip_prefix('@').is_some_and(|c| g.funcs[g.cur as usize].name == c) => true,
        // (`site:<n>`: a node of that site)
        NK::Field(s, _) | NK::Dyn(s) | NK::Elem(s) | NK::Meta(s, _) if w.strip_prefix("site:").is_some_and(|n| n.parse() == Ok(s)) => true,
        NK::Ret(f) | NK::Param(f, _) | NK::This(f) => g.funcs[f as usize].name == w,
        NK::Field(_, ki) => g.keys[ki as usize] == w,
        _ => false,
    });
    if hit {
        let f = &g.funcs[g.cur as usize];
        let op = f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == g.cur_dst).map(|i| format!("{:?}", i.op)).unwrap_or_default();
        eprintln!("topdbg: {k:?} becomes Top in {} v{}: {op}; incoming top={} objs={}", fname(g, g.cur), g.cur_dst, v.top, v.objs.len());
    }
}

/// the instruction being evaluated, or the terminator with what every edge into its target passes (TSN_V2_ESCDBG)
fn esc_where(g: &G) -> String {
        let f = &g.funcs[g.cur as usize];
        let d = |x: &ValId| format!("v{x} = {:?} [{:?}]", f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == *x).map(|i| &i.op), g.vals[g.cur as usize].get(*x as usize).map(|v| (v.top, v.prim, v.objs.iter().take(6).map(|&s| format!("{s}{}:{}", if g.esc[s as usize] { "E" } else { "" }, site_name(g, s))).collect::<Vec<_>>())));
        // (an instruction: with what each operand is defined as and holds, (top, objects))
        let op = f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == g.cur_dst).map(|i| format!("{:?} <- {:?}", i.op, operands(&i.op).iter().map(d).collect::<Vec<_>>())).unwrap_or_else(|| format!("{:?}", f.blocks.get(g.cur_blk).map(|b| &b.term)));
        let defs: Vec<String> = match f.blocks.get(g.cur_blk).map(|b| &b.term) {
            Some(Term::Jump(t, _)) => f
                .blocks
                .iter()
                .enumerate()
                .flat_map(|(bi, b)| match &b.term {
                    Term::Jump(u, a) if u == t => a.iter().map(|x| format!("from b{bi}: {}", d(x))).collect(),
                    Term::Branch(_, u, ta, e, ea) => {
                        let mut r: Vec<String> = Vec::new();
                        if u == t {
                            r.extend(ta.iter().map(|x| format!("from b{bi}: {}", d(x))));
                        }
                        if e == t {
                            r.extend(ea.iter().map(|x| format!("from b{bi}: {}", d(x))));
                        }
                        r
                    }
                    _ => Vec::new(),
                })
                .collect(),
            _ => Vec::new(),
        };
    format!("{op} {defs:?}")
}

/// TSN_V2_ESCDBG=<key>: print where an object literal with that key escapes (the instruction being evaluated)
pub(super) fn esc_debug(g: &G, s: u32) {
    static W: std::sync::OnceLock<Option<String>> = std::sync::OnceLock::new();
    let Some(w) = W.get_or_init(|| std::env::var("TSN_V2_ESCDBG").ok()) else { return };
    // (`fn:<name>`: a function object of that name, a class constructor too; with the block's terminator)
    if let Some(n) = w.strip_prefix("fn:")
        && let SiteKind::Closure(t) = g.sites[s as usize]
        && g.funcs[t as usize].name == n
    {
        eprintln!("escdbg: fn {n} (site {s}) escapes in {} v{}: {}", fname(g, g.cur), g.cur_dst, esc_where(g));
        // (a function without a source position, e.g. one the front end made: its MIR)
        if g.funcs[g.cur as usize].locs.is_empty() {
            eprintln!("{}", mir::print(&g.funcs[g.cur as usize]));
        }
        return;
    }
    // (`site:<n>`: that site, of any kind)
    if w.strip_prefix("site:").is_some_and(|n| n.split('+').any(|n| n.parse() == Ok(s))) {
        eprintln!("escdbg: site {s} {} escapes in {} v{}: {}", site_name(g, s), fname(g, g.cur), g.cur_dst, esc_where(g));
        return;
    }
    if let SiteKind::Obj(_, keys) = &g.sites[s as usize]
        && (keys.iter().any(|k| k == w) || (w == "{}" && keys.is_empty()))
    {
        eprintln!("escdbg: site {s} {keys:?} escapes in {} v{}: {}", fname(g, g.cur), g.cur_dst, esc_where(g));
    }
}

/// TSN_V2_RODBG=<function name>: at every flow into a parameter / by-value slot of a function so named, its read-only
/// summary, the facts it needs, and every incoming object's state (why a literal does or does not stay out of Top)
pub(super) fn ro_debug(g: &G, k: NK, t: &AV, v: &AV) {
    static W: std::sync::OnceLock<Option<String>> = std::sync::OnceLock::new();
    let Some(w) = W.get_or_init(|| std::env::var("TSN_V2_RODBG").ok()) else { return };
    let (f, i) = match k {
        NK::Param(f, i) => (f, i),
        NK::Env(f, n) => (f, g.funcs[f as usize].nparams + n),
        _ => return,
    };
    if !w.split(',').any(|w| g.funcs[f as usize].name == w) {
        return;
    }
    let inh = |x: u32| g.nid.get(&NK::Inh(x)).is_some_and(|&n| !g.nodes[n as usize].is_empty());
    let sum = g.ro[f as usize].get(i as usize).cloned().flatten();
    let objs: Vec<String> = v.objs.iter().map(|&s| format!("{s}:{}{}{}:{:?}", if g.esc[s as usize] { "E" } else { "" }, if g.unsealed[s as usize] { "U" } else { "" }, if g.leak[s as usize] { "L" } else { "" }, g.sites[s as usize])).collect();
    eprintln!(
        "rodbg: {k:?} of {} from {} v{}: summary {sum:?}; fn_esc {} t.top {} t.objs {} v.top {}; INH_ALL {} INH_ACC {}; in {objs:?}",
        fname(g, f),
        fname(g, g.cur),
        g.cur_dst,
        g.fn_esc[f as usize],
        t.top,
        t.objs.len(),
        v.top,
        inh(INH_ALL),
        inh(INH_ACC)
    );
}

/// a short description of site `s` (debug output)
pub(super) fn site_name(g: &G, s: u32) -> String {
    match &g.sites[s as usize] {
        SiteKind::Closure(f) => format!("fn {}", g.funcs[*f as usize].name),
        SiteKind::Obj(..) if g.cls.inst.contains(&s) || g.cls.finst.contains_key(&s) => "instance".into(),
        SiteKind::Obj(..) if g.cls.proto_class.contains_key(&s) || g.cls.fproto.contains_key(&s) => "prototype".into(),
        SiteKind::Obj(_, k) => format!("{{{}}}", k.iter().take(4).cloned().collect::<Vec<_>>().join(",")),
        k => format!("{k:?}"),
    }
}

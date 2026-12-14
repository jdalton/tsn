//! Entry contracts, step 1 (docs/design-v2-ir.md §11; TSN_V2_CONTRACT=off|on|count, default on).
//!
//! A method of a class's prototype (`method_class`) gets a `this` contract: `this` is an instance of the class (or a
//! subclass) whose first n own keys are the keys the constructor chain gives every instance before anything can observe it
//! (`layout`: the init prefixes of the chain, base first), as writable data properties in inline slots, and on whose
//! prototype chain each method `this.m()` names resolves to the one function class-hierarchy analysis finds (no subclass
//! overrides it). The method's entry checks that once (rt/tsn2_contract.h, cached per hidden class and prototype epoch;
//! lir_contract.rs emits it) and throws a TypeError when it fails; the body then reads / writes those keys at their slots
//! with no test (IPred::InstSlot proven) and calls those methods directly (IPred::Direct: inlinable).
//! `count`: the check runs and counts (passes, failures) but the body is compiled as without contracts.
use super::*;

#[derive(Clone, Debug, PartialEq)]
pub struct Contract {
    /// `Class.method` for the message
    pub name: String,
    /// keys 0..n of `this` (the ones the body relies on: up to the last slot it uses)
    pub keys: Vec<String>,
    /// methods `this.m()` calls directly: key, target
    pub methods: Vec<(String, DeclId)>,
    /// per key: the body writes it (it must not be read-only: `Object.freeze(this)` in a constructor is fine for readers)
    pub writes: Vec<bool>,
    /// contract calls that stay calls (inline.rs `sites`): a callee larger than `inline_max` of the call's static heat is called directly, not copied
    /// (the copies grew pi's .text by 0.7%; a direct call is already smaller than the method load and IC call it replaces)
    pub noinl: Vec<ValId>,
    /// direct callees on `this` called past their own check (this one covers it)
    pub trusted: Vec<DeclId>,
    /// the body relies on it (on); false: count only
    pub apply: bool,
    /// a class constructor (no check): the inline capacity its instances get, so that every key of the class chain's
    /// layout stays in an inline slot (base keys included: today's hint counts only the constructor's own keys)
    pub cap: Option<u32>,
    /// what a failed check does: throw (the program's types lied), or (an assumed contract, `Assume`) say false to the
    /// caller's guard, which runs the generic body instead (lir_contract.rs `guard`)
    pub on_fail: OnFail,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum OnFail {
    #[default]
    Throw,
    Generic,
}

/// A contract the caller assumes for function fi (G::assumed, filled by the AGO hints, w-v2ago): `this` is an instance of
/// class site `this_class` (any function, not only that class's methods); `params[i]`: a class site for parameter i (not
/// used yet: only `this` has contracts). `on_fail`: Generic for a guarded clone.
#[derive(Clone, Debug, Default)]
pub struct Assume {
    pub this_class: Option<u32>,
    pub params: Vec<Option<u32>>,
    pub on_fail: OnFail,
}

/// TSN_V2_CONTRACT: 0 off, 1 on (the default), 2 count
pub fn mode() -> u8 {
    static M: std::sync::OnceLock<u8> = std::sync::OnceLock::new();
    // (also `contract=on` / `contract=count` in TSN_V2_OPT: the A/B tools pass that through)
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_CONTRACT").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("contract=").map(str::to_string)));
        // (default on since 2026-12-09: corpus, pi e2e and pi .text pass)
        match v.as_deref() {
            Some("off") => 0,
            Some("count") => 2,
            _ => 1,
        }
    })
}

/// What a failed `this` check does (2026-12-09: a `this` that is not an instance is legal JavaScript — a Proxy, `.call`,
/// Reflect.apply): run the function's generic body (predict_rcon.rs: the contract's body is a clone the entry calls when the
/// check passes). `TSN_V2_CONTRACT_FAIL=throw` (or `contract_fail=throw` in TSN_V2_OPT): one body that throws (before 12-09 18:00Z).
pub fn on_fail_generic() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_CONTRACT_FAIL").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("contract_fail=").map(str::to_string)));
        v.as_deref() != Some("throw")
    })
}

fn node<'a>(g: &'a G, k: NK) -> Option<&'a AV> {
    g.nid.get(&k).map(|&n| &g.nodes[n as usize])
}

/// the class site a class site extends, as the program's own code gave it (not the escape's Top)
pub(super) fn parent(g: &G, c: u32) -> Option<u32> {
    let p = node(g, NK::Meta(c, class::PARENT))?;
    (p.objs.len() == 1 && g.cls.class.contains_key(&p.objs[0])).then(|| p.objs[0])
}

/// A layout key: a public key, or a private name "\u{1}<cell site>" ("\u{2}<cell site>": a private method's brand entry).
fn priv_key(method: bool, site: u32) -> String {
    format!("{}{site}", if method { '\u{2}' } else { '\u{1}' })
}

/// The init prefix of constructor ct (as predict_class.rs `init_of`, with private names): the keys it gives `this`, in order,
/// before anything can observe it; true: that is the whole body. The set: the keys a [[Set]] (`this.k = v`) adds first, not
/// a field definition (a define never calls a setter).
fn prefix(g: &G, ct: u32) -> (Vec<String>, bool, FxHashSet<String>) {
    let f = &g.funcs[ct as usize];
    let derived = g.cls.init.get(&ct).is_some_and(|i| i.derived);
    let mut def: FxHashMap<ValId, &Op> = FxHashMap::default();
    for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
        def.insert(i.dst, &i.op);
    }
    let cell = |x: ValId| -> Option<u32> {
        let Some(Op::LoadCell(c)) = def.get(&x) else { return None };
        let a = g.vals[ct as usize].get(*c as usize)?;
        (a.objs.len() == 1 && !a.top && matches!(g.sites[a.objs[0] as usize], SiteKind::Cell)).then(|| a.objs[0])
    };
    let mut this: FxHashSet<ValId> = FxHashSet::default();
    let mut keys: Vec<String> = Vec::new();
    let mut set: FxHashSet<String> = FxHashSet::default();
    let mut seen = vec![false; f.blocks.len()];
    let mut bi = 0usize;
    loop {
        if seen[bi] {
            return (keys, false, set);
        }
        seen[bi] = true;
        let b = &f.blocks[bi];
        for i in &b.insts {
            if matches!(i.exc, mir::Exc::To(..)) {
                return (keys, false, set);
            }
            let t = |x: &ValId| this.contains(x);
            let uses = operands(&i.op).iter().any(|x| this.contains(x));
            let k = |x: ValId| match def.get(&x) {
                Some(Op::Const(mir::Const::Str(k))) => Some(k.clone()),
                _ => None,
            };
            let add = match &i.op {
                Op::This if !derived || f.kind == crate::hir::FnKind::ClassDerivedDefault => {
                    this.insert(i.dst);
                    None
                }
                Op::Class(mir::ClassOp::BindThis, _) if derived => {
                    this.insert(i.dst);
                    None
                }
                Op::Class(mir::ClassOp::CheckThis, xs) if t(&xs[0]) => {
                    this.insert(i.dst);
                    None
                }
                Op::Class(mir::ClassOp::DefineField, xs) if t(&xs[0]) && !t(&xs[1]) && !t(&xs[2]) => match k(xs[1]) {
                    Some(k) => Some(k),
                    None => return (keys, false, set),
                },
                // (`this.__proto__ = v` runs Object.prototype's setter: no key)
                Op::SetProp(o, k, x) if t(o) && !t(x) && k != "__proto__" => {
                    if !keys.contains(k) {
                        set.insert(k.clone());
                    }
                    Some(k.clone())
                }
                Op::GetProp(o, k) if t(o) && keys.contains(k) => None,
                Op::Class(mir::ClassOp::PrivAdd { method, .. }, xs) if t(&xs[0]) && !t(&xs[2]) => match cell(xs[1]) {
                    Some(c) => Some(priv_key(*method, c)),
                    None => return (keys, false, set),
                },
                Op::Class(mir::ClassOp::PrivGet(_), xs) if t(&xs[0]) && cell(xs[1]).is_some_and(|c| keys.contains(&priv_key(false, c))) => None,
                Op::Class(mir::ClassOp::PrivSet(_), xs) if t(&xs[0]) && !t(&xs[2]) && cell(xs[1]).is_some_and(|c| keys.contains(&priv_key(false, c))) => None,
                _ if !uses => None,
                _ => return (keys, false, set),
            };
            if let Some(k) = add
                && !keys.contains(&k)
            {
                keys.push(k);
            }
        }
        match &b.term {
            Term::Jump(n, a) if !a.iter().any(|x| this.contains(x)) => bi = *n as usize,
            Term::Return(_) => return (keys, true, set),
            // a two-way branch whose arms touch nothing of `this` and meet again (a parameter default `x = 32`, `a ?? b`
            // before or after super()): on at the join
            Term::Branch(c, t, ta, e, ea) if !this.contains(c) && !ta.iter().chain(ea).any(|x| this.contains(x)) => match join(f, *t, *e, &this) {
                Some(j) => bi = j,
                None => return (keys, false, set),
            },
            _ => return (keys, false, set),
        }
    }
}

/// The block where the two arms of a branch (from t and from e) meet, each arm a chain of at most 8 blocks joined by
/// jumps whose instructions use nothing of `this` and cannot throw to a handler.
fn join(f: &mir::Func, t: mir::BlockId, e: mir::BlockId, this: &FxHashSet<ValId>) -> Option<usize> {
    let arm = |s: mir::BlockId| -> Vec<usize> {
        let mut out = vec![s as usize];
        let mut b = s as usize;
        for _ in 0..8 {
            let blk = &f.blocks[b];
            let clean = blk.insts.iter().all(|i| !matches!(i.exc, mir::Exc::To(..)) && !matches!(i.op, Op::This | Op::Class(..)) && !operands(&i.op).iter().any(|x| this.contains(x)));
            match &blk.term {
                Term::Jump(n, a) if clean && !a.iter().any(|x| this.contains(x)) => {
                    b = *n as usize;
                    out.push(b);
                }
                _ => break,
            }
        }
        out
    };
    let (pt, pe) = (arm(t), arm(e));
    // (the last block of each chain is the first one not walked through: the join must be such a block or the other arm's
    // start)
    pt.iter().position(|x| pe.contains(x)).filter(|&k| {
        let j = pt[k];
        let ke = pe.iter().position(|y| *y == j).unwrap();
        // every block before the join on both arms was walked through (clean, ending in a jump)
        (k == 0 || k < pt.len()) && (ke == 0 || ke < pe.len()) && pt[..k].iter().chain(&pe[..ke]).all(|&x| {
            let blk = &f.blocks[x];
            matches!(blk.term, Term::Jump(..)) && blk.insts.iter().all(|i| !matches!(i.exc, mir::Exc::To(..)) && !matches!(i.op, Op::This | Op::Class(..)) && !operands(&i.op).iter().any(|y| this.contains(y)))
        })
    }).map(|k| pt[k])
}

/// keys every instance of class site c has first, in this order (None: none known); true: the chain's constructors are
/// all their init prefix (a subclass's keys come right after)
fn layout(g: &G, c: u32, depth: u32) -> Option<(Vec<String>, bool)> {
    layout_s(g, c, depth).map(|(ks, closed, _)| (ks, closed))
}

/// TSN_V2_LAYOUT_CUT=all (or `layout_cut=all` in TSN_V2_OPT): cut a layout at any key some prototype has an accessor for,
/// a field's too (before 12-09)
fn old_cut() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_LAYOUT_CUT").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("layout_cut=").map(str::to_string)));
        v.as_deref() == Some("all")
    })
}

/// layout, with the keys a [[Set]] adds first (`prefix`)
fn layout_s(g: &G, c: u32, depth: u32) -> Option<(Vec<String>, bool, FxHashSet<String>)> {
    let &(ct, _) = g.cls.class.get(&c)?;
    let init = g.cls.init.get(&ct)?;
    if !init.own_this || depth > 16 {
        return None;
    }
    let (own, closed, mut set) = prefix(g, ct);
    // (a key some prototype has an accessor for, added by `this.k = v`: that may call a setter instead of adding it. A
    // field definition defines it whatever the prototypes have: not cut there, so a library's `get buffer()` does not
    // cut every class's `buffer` field. TSN_V2_LAYOUT_CUT=all: the old cut at any accessor key)
    let old = old_cut();
    let acc = |k: &String, set: &FxHashSet<String>| (old || set.contains(k)) && g.cls.accessor_keys.values().any(|a| a.contains(k));
    // (true: nothing cut. A cut layout is only a prefix of the instances' keys: not closed, so no subclass's keys come
    // right after it — noble-hashes' SHA1 got its own fields at the slots of HashMD's cut `buffer`, `view`, ...)
    let cut = |mut ks: Vec<String>, set: &FxHashSet<String>| {
        let n = ks.len();
        if let Some(i) = ks.iter().position(|k| acc(k, set)) {
            ks.truncate(i);
        }
        let whole = ks.len() == n;
        (ks, whole)
    };
    if !init.derived {
        let (ks, whole) = cut(own, &set);
        return Some((ks, closed && whole, set));
    }
    let (mut ks, pclosed, pset) = layout_s(g, parent(g, c)?, depth + 1)?;
    if pclosed {
        // (a key the parent defines stays defined: the subclass's `this.k = v` of it is no add)
        set.retain(|k| !ks.contains(k));
        ks.extend(own.into_iter().filter(|k| !ks.contains(k)).collect::<Vec<_>>());
    }
    set.extend(pset);
    let (ks, whole) = cut(ks, &set);
    Some((ks, pclosed && closed && whole, set))
}

/// the layout of class site c's instances (`layout`; predict_rcon.rs)
pub(super) fn layout_of(g: &G, c: u32) -> Option<Vec<String>> {
    layout(g, c, 0).map(|l| l.0)
}

/// function fi's heat (src/heat.rs: cold when no loop may run it, hot when a loop calls it directly, or its hint;
/// predict_rcon.rs)
pub(super) fn heat(g: &G, fi: u32) -> crate::heat::Heat {
    let f = &g.funcs[fi as usize];
    let stat = scan(g, |sc| crate::heat::static_func(sc.hot.contains(&f.id), sc.lc.contains(&f.id)));
    crate::heat::func(f.id, stat).0
}

/// the inline capacity instances of class site c need: one more than the longest layout of its chain
fn need(g: &G, c: u32) -> usize {
    let mut x = Some(c);
    let mut n = 0;
    for _ in 0..16 {
        let Some(y) = x else { break };
        n = n.max(layout(g, y, 0).map_or(0, |l| l.0.len() + 1));
        x = parent(g, y);
    }
    n
}

/// §11.4 static scan, once per program (`Scan`).
pub(super) struct Scan {
    /// keys the program writes by name anywhere other than a class body's method definitions (a [[Set]], `super.k = v`, a
    /// field, a constant computed key, or a string argument of any call: `Object.defineProperty(o, "k", d)`, `Reflect.set`,
    /// ...): a method of such a name may be replaced or shadowed, no contract call of it. Per key, the objects written
    /// (`Recv`): a [[Set]] on objects of no class of the method's chain does not touch it
    written: FxHashMap<String, Recv>,
    /// keys read as a value (`C.prototype.m`, `o.m.call(...)`): a method of that name may run on any `this`, no contract —
    /// unless every receiver of such a read is known to be no prototype / instance of the method's chain (`Recv`; the
    /// global `process` read as a value no longer costs every class method named `process` its contract)
    read: FxHashMap<String, Recv>,
    /// class sites whose instances / prototype the program hands to Object.create / setPrototypeOf / `__proto__`, with their
    /// ancestors: objects without the class's layout inherit their methods, no contracts for them
    dynamic: FxHashSet<u32>,
    /// the program reads the global `Proxy` (a proxy forwarding to an instance, pi's `theme`, calls the class's methods with
    /// the proxy as `this`): legal JavaScript a failed check must not throw for (2026-12-09) — no `this` contracts
    /// until a failed check runs the generic body (OnFail::Generic)
    proxy: bool,
    /// class sites whose instances or prototype may change layout, or whose methods may run on another `this` (a proxy's
    /// target, a defining / deleting / freezing call's target, a computed-key read of a method): `provable`
    layout_mut: FxHashSet<u32>,
    /// the same for an unknown object (every class): the first few places
    layout_any: Vec<String>,
    /// the functions a loop may run (predict_hot.rs): only they get contracts (a check costs code; REPORT-v2pi §29)
    pub(super) hot: FxHashSet<DeclId>,
    /// the functions a loop calls directly (predict_hot.rs `loop_callees`): one more unit of static heat for their calls
    pub(super) lc: FxHashSet<DeclId>,
    /// reverse index of `parent(g, c)`: parent class site → direct child class sites
    children: FxHashMap<u32, Vec<u32>>,
    /// reverse index of `g.cls.proto_meth`: method function → key name
    proto_meth_by_fn: FxHashMap<u32, String>,
    /// reverse index of `g.cls.class`: constructor function → min class site
    class_by_ctor: FxHashMap<u32, u32>,
    /// reverse index of private methods: closure function → unique class site (`priv_method_class`)
    priv_method_class: FxHashMap<u32, u32>,
}

pub(super) fn prewarm(g: &G) {
    if mode() != 0 {
        let _ = g.ctr_scan.get_or_init(|| scan_program(g));
    }
}

fn scan<R>(g: &G, f: impl FnOnce(&Scan) -> R) -> R {
    // One scan per solve (a field of G: the threads that predict its functions share it). A cache keyed by the solve's
    // addresses and sizes was wrong: the solve after inlining can sit at the same address with the same sizes, and kept the
    // scan of the program before inlining (its `hot` set, its class sites) depending on the allocator, so a release and a
    // debug build of tsn emitted different C (2026-12-09).
    f(g.ctr_scan.get_or_init(|| scan_program(g)))
}

/// The class sites whose instances / prototype the program hands to Object.create / setPrototypeOf / `__proto__`, with
/// their ancestors (`Scan::dynamic`).
pub(super) fn dynamic_classes(g: &G) -> FxHashSet<u32> {
    let inst_class = &g.cls.class_of_inst;
    let mut marked: Vec<u32> = Vec::new();
    for (fi, f) in g.funcs.iter().enumerate() {
        let fi_u = fi as u32;
        let mut mark = |x: ValId| {
            for &o in g.vals[fi].get(x as usize).map_or(&[][..], |a| a.objs.as_slice()) {
                if let Some(&c) = g.cls.proto_class.get(&o).or(inst_class.get(&o)) {
                    marked.push(c);
                }
            }
            // `C.prototype` whose value the solve lost (an escaped class): the class itself
            if let Some(Op::GetProp(c, k)) = g.def_inst(fi_u, x).map(|i| &i.op)
                && k == "prototype"
            {
                for &o in g.vals[fi].get(*c as usize).map_or(&[][..], |a| a.objs.as_slice()) {
                    if g.cls.class.contains_key(&o) {
                        marked.push(o);
                    }
                }
            }
        };
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::SetProp(_, k, v) if k == "__proto__" => mark(*v),
                Op::CallMethod(_, k, args, _) if k == "create" || k == "setPrototypeOf" => args.iter().for_each(|&a| mark(a)),
                Op::Prim(Prim::LitProto, xs) => xs.iter().for_each(|&a| mark(a)),
                _ => {}
            }
        }
    }
    let mut out = FxHashSet::default();
    while let Some(c) = marked.pop() {
        if out.insert(c)
            && let Some(p) = parent(g, c)
        {
            marked.push(p);
        }
    }
    out
}

/// The receivers of a key's reads / writes (`Scan`): None = any object (an unknown receiver, a string key in a call);
/// else the object sites the solve gives the receivers
pub(super) type Recv = Option<FxHashSet<u32>>;

fn add_recv(m: &mut FxHashMap<String, Recv>, k: &str, objs: Option<&[u32]>) {
    // TSN_V2_CONTRACT_BYNAME=1: every read / write counts whatever its receiver (before 12-09)
    let objs = if by_name() { None } else { objs };
    let e = m.entry(k.to_string()).or_insert_with(|| Some(FxHashSet::default()));
    match (e.as_mut(), objs) {
        (None, _) => {}
        (Some(_), None) => *e = None,
        (Some(s), Some(os)) => s.extend(os.iter().copied()),
    }
}

/// TSN_V2_CONTRACT_KEYDBG=<key>: stderr lists what makes the scan count key as read / written on any object
fn keydbg(k: &str) -> bool {
    static M: std::sync::OnceLock<Option<String>> = std::sync::OnceLock::new();
    M.get_or_init(|| std::env::var("TSN_V2_CONTRACT_KEYDBG").ok()).as_deref() == Some(k)
}

fn by_name() -> bool {
    static M: std::sync::OnceLock<bool> = std::sync::OnceLock::new();
    *M.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        std::env::var("TSN_V2_CONTRACT_BYNAME").is_ok_and(|v| v == "1") || opt.split(',').any(|t| t.trim() == "contract_byname=1")
    })
}

/// the object sites a [[Get]] / [[Set]] of a method of class site c (or of a method c's instances inherit) may land on:
/// the prototypes and instances of c's chain, its ancestors and every class extending it
fn chain_objs(g: &G, sc: &Scan, c: u32) -> FxHashSet<u32> {
    let mut cs: FxHashSet<u32> = FxHashSet::default();
    let mut x = Some(c);
    for _ in 0..16 {
        let Some(y) = x else { break };
        cs.insert(y);
        x = parent(g, y);
    }
    let mut st: Vec<(u32, u8)> = vec![(c, 0)];
    while let Some((cur, d)) = st.pop() {
        if d >= 16 {
            continue;
        }
        if let Some(ch) = sc.children.get(&cur) {
            for &c2 in ch {
                if cs.insert(c2) {
                    st.push((c2, d + 1));
                }
            }
        }
    }
    let mut out = FxHashSet::default();
    for c in cs {
        if let Some(&(_, p)) = g.cls.class.get(&c) {
            out.insert(p);
        }
        if let Some(&i) = g.cls.inst_of.get(&c) {
            out.insert(i);
        }
    }
    out
}

/// key k is read (or written) on an object that may be a prototype / instance of class site c's chain
fn touches(m: &FxHashMap<String, Recv>, g: &G, sc: &Scan, k: &str, c: u32) -> bool {
    match m.get(k) {
        None => false,
        Some(None) => true,
        Some(Some(os)) => {
            if os.is_empty() {
                return false;
            }
            let ch = chain_objs(g, sc, c);
            os.iter().any(|o| ch.contains(o))
        }
    }
}

fn scan_program(g: &G) -> Scan {
    let mut children: FxHashMap<u32, Vec<u32>> = FxHashMap::default();
    let mut class_by_ctor: FxHashMap<u32, u32> = FxHashMap::default();
    let mut pmc: FxHashMap<u32, Option<u32>> = FxHashMap::default();
    for (&c, &(ct, _)) in &g.cls.class {
        class_by_ctor.entry(ct).and_modify(|x| *x = (*x).min(c)).or_insert(c);
        if let Some(p) = parent(g, c) {
            children.entry(p).or_default().push(c);
        }
        let f = &g.funcs[ct as usize];
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::Class(mir::ClassOp::PrivAdd { method: true, .. }, xs) = &i.op
                && let Some(a) = g.vals[ct as usize].get(xs[2] as usize)
            {
                for &o in &a.objs {
                    if let SiteKind::Closure(fi) = g.sites[o as usize] {
                        let e = pmc.entry(fi).or_insert(Some(c));
                        if a.objs.len() != 1 || *e != Some(c) {
                            *e = None;
                        }
                    }
                }
            }
        }
    }
    let priv_method_class: FxHashMap<u32, u32> = pmc.into_iter().filter_map(|(fi, c)| c.map(|c| (fi, c))).collect();
    let mut proto_meth_by_fn: FxHashMap<u32, String> = FxHashMap::default();
    for ((_, k), &fi) in &g.cls.proto_meth {
        proto_meth_by_fn.entry(fi).or_insert_with(|| k.clone());
    }
    let ((hot, lc), mut sc) = rayon::join(
        || rayon::join(|| super::hot::repeated(g, false), || super::hot::loop_callees(g)),
        || {
            let mut sc = Scan {
                written: FxHashMap::default(),
                read: FxHashMap::default(),
                dynamic: FxHashSet::default(),
                proxy: false,
                layout_mut: FxHashSet::default(),
                layout_any: Vec::new(),
                hot: FxHashSet::default(),
                lc: FxHashSet::default(),
                children,
                proto_meth_by_fn,
                class_by_ctor,
                priv_method_class,
            };
    let inst_class = &g.cls.class_of_inst;
    let mut marked: Vec<u32> = Vec::new();
    // reads from a built-in prototype (`Object.prototype.toString.call(x)`): no class's prototype or instance, unless the
    // program writes that global
    let mut builtin_reads: Vec<(String, String)> = Vec::new();
    let mut applied_cls: Vec<u32> = Vec::new();
    // (names written as a property by name — `globalThis.Object = X` — or by a defining call's string argument)
    let mut gw: FxHashSet<String> = FxHashSet::default();
    const BUILTIN: [&str; 14] = ["Object", "Array", "Function", "String", "Number", "Boolean", "Symbol", "BigInt", "Error", "RegExp", "Date", "Map", "Set", "Promise"];
    let mut used: Vec<bool> = Vec::new();
    for (fi, f) in g.funcs.iter().enumerate() {
        let fi_u = fi as u32;
        let def_op = |x: ValId| g.def_inst(fi_u, x).map(|i| &i.op);
        let builtin_proto = |o: ValId| -> Option<&str> {
            let Some(Op::GetProp(x, p)) = def_op(o) else { return None };
            let Some(Op::Global(n)) = def_op(*x) else { return None };
            (p == "prototype" && BUILTIN.contains(&n.as_str())).then_some(n.as_str())
        };
        used.clear();
        used.resize(f.tys.len(), false);
        let by_name_flag = by_name();
        let on_fail_gen = on_fail_generic();
        for b in &f.blocks {
            for i in &b.insts {
                if matches!(&i.op, Op::Global(n) if n == "Proxy") && !on_fail_gen {
                    sc.proxy = true;
                }
                match &i.op {
                    Op::Call(m, t, args)
                        if !by_name_flag
                            && matches!(def_op(*m), Some(Op::GetProp(o, _)) if o == t)
                            && m != t
                            && !args.contains(m) =>
                    {
                        if let Some(u) = used.get_mut(*t as usize) {
                            *u = true;
                        }
                        for &a in args {
                            if let Some(u) = used.get_mut(a as usize) {
                                *u = true;
                            }
                        }
                    }
                    // (an inlined call's guard compares the loaded method with its target: not a read of it as a value)
                    Op::Native(n, _) if n.starts_with(crate::inline::FNIS) || n.starts_with(crate::mir_yieldstar::GENIS) => {}
                    op => for_each_operand(op, |x| {
                        if let Some(u) = used.get_mut(x as usize) {
                            *u = true;
                        }
                    }),
                }
            }
            for (_, a) in mir::edges(b) {
                for &x in a {
                    if let Some(u) = used.get_mut(x as usize) {
                        *u = true;
                    }
                }
            }
            for x in term_uses(&b.term) {
                if let Some(u) = used.get_mut(x as usize) {
                    *u = true;
                }
            }
        }
        let mut mark = |x: ValId| {
            for &o in g.vals[fi].get(x as usize).map_or(&[][..], |a| a.objs.as_slice()) {
                if let Some(&c) = g.cls.proto_class.get(&o).or(inst_class.get(&o)) {
                    marked.push(c);
                }
            }
        };
        let recv = |x: ValId| -> Option<&[u32]> { g.vals[fi].get(x as usize).filter(|a| !a.top).map(|a| a.objs.as_slice()) };
        let lm = |x: ValId, why: &str, sc: &mut Scan| match recv(x) {
            None => {
                let w = format!("{why} in {}", f.name);
                if sc.layout_any.len() < 24 && !sc.layout_any.contains(&w) {
                    sc.layout_any.push(w);
                }
            }
            Some(os) => {
                for o in os {
                    if let Some(&c) = g.cls.proto_class.get(o).or(inst_class.get(o)) {
                        sc.layout_mut.insert(c);
                    }
                }
            }
        };
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::Construct(c, args, _, _) if matches!(def_op(*c), Some(Op::Global(n)) if n == "Proxy") => {
                    if let Some(&t) = args.first() {
                        lm(t, "proxy-target", &mut sc);
                    }
                }
                Op::CallMethod(_, m, args, _) if matches!(m.as_str(), "defineProperty" | "defineProperties" | "__defineSetter__" | "__defineGetter__" | "deleteProperty" | "freeze" | "seal" | "preventExtensions" | "setPrototypeOf" | "create") => {
                    if let Some(&t) = args.first() {
                        lm(t, m, &mut sc);
                    }
                }
                Op::Prim(Prim::Delete, xs) if !xs.is_empty() => lm(xs[0], "delete", &mut sc),
                _ => {}
            }
            // a method read by a computed key and applied to another `this` (`o[k].call(x)`, `.apply`, `.bind`,
            // `Reflect.apply(o[k], x, a)`): its class's methods may run on any `this`
            let applied = match &i.op {
                Op::CallMethod(fv, m, _, _) if matches!(m.as_str(), "call" | "apply" | "bind") => Some(*fv),
                Op::CallMethod(r, m, args, _) if m == "apply" && matches!(def_op(*r), Some(Op::Global(n)) if n == "Reflect") => args.first().copied(),
                _ => None,
            };
            if let Some(fv) = applied
                && let Some(Op::GetElem(o, _) | Op::LoadMethodElem(o, _)) = def_op(fv)
            {
                lm(*o, "computed-method-applied", &mut sc);
                match recv(*o) {
                    // (an unknown receiver: lib's EventEmitter does `Reflect.apply(this._events[type], ...)`, so that
                    // would cost every program every contract; step 2, a failed check running the generic body, closes it)
                    None => {}
                    Some(_) => {
                        for &x in g.vals[fi].get(*o as usize).map_or(&[][..], |a| a.objs.as_slice()) {
                            if let Some(&c) = g.cls.proto_class.get(&x).or(inst_class.get(&x)) {
                                applied_cls.push(c);
                            }
                        }
                    }
                }
            }
            // a computed-key read whose value is used (not `o[k](...)`, a call on o itself) may read any method of o's class as
            // a value (`t[prop]` in a Proxy's get trap): those classes get no contract (a key the solve
            // proves a number names no method). On an unknown receiver that would be every class (measured: htmlparser2 and
            // lru-cache lose every contract to lib's computed reads), so there only the reads applied to another `this`
            // count (above), and any use of the global `Proxy`
            if let Op::GetElem(o, k) = &i.op
                && used.get(i.dst as usize).copied().unwrap_or(false)
            {
                let ka = g.vals[fi].get(*k as usize);
                let numeric = ka.is_some_and(|a| !a.top && a.objs.is_empty() && a.prim & !P_NUM == 0);
                match def_op(*k) {
                    Some(Op::Const(mir::Const::Str(key))) => add_recv(&mut sc.read, key, recv(*o)),
                    _ if numeric || by_name_flag => {}
                    _ => match {
                        lm(*o, "computed-read", &mut sc);
                        recv(*o)
                    } {
                        None => {}
                        Some(os) => {
                            for x in os {
                                if let Some(&c) = g.cls.proto_class.get(x).or(inst_class.get(x)) {
                                    applied_cls.push(c);
                                }
                            }
                        }
                    },
                }
            }
            match &i.op {
                Op::SetProp(o, k, v) => {
                    gw.insert(k.clone());
                    if recv(*o).is_none() && keydbg(k) {
                        eprintln!("contract key {k}: written on an unknown receiver in {}: {:?}", f.name, i.op);
                    }
                    add_recv(&mut sc.written, k, recv(*o));
                    if k == "__proto__" {
                        mark(*v);
                    }
                }
                Op::GetProp(o, k) if used.get(i.dst as usize).copied().unwrap_or(false) => {
                    if recv(*o).is_none() && keydbg(k) {
                        eprintln!("contract key {k}: read as a value from an unknown receiver in {}: {:?}", f.name, i.op);
                    }
                    match builtin_proto(*o) {
                        Some(n) if recv(*o).is_none() && !by_name_flag => builtin_reads.push((k.clone(), n.to_string())),
                        _ => add_recv(&mut sc.read, k, recv(*o)),
                    }
                }
                Op::CallMethod(_, k, args, _) if k == "create" || k == "setPrototypeOf" => args.iter().for_each(|&a| mark(a)),
                Op::Prim(Prim::LitProto, xs) => xs.iter().for_each(|&a| mark(a)),
                Op::Class(mir::ClassOp::DefineMethod { .. }, _) | Op::GetProp(..) | Op::Const(_) => {}
                // (a comparison's operands go nowhere: `id === "process"` writes no key)
                Op::Bin(crate::hir::BinOp::Lt | crate::hir::BinOp::Le | crate::hir::BinOp::Gt | crate::hir::BinOp::Ge | crate::hir::BinOp::StrictEq | crate::hir::BinOp::StrictNe | crate::hir::BinOp::LooseEq | crate::hir::BinOp::LooseNe | crate::hir::BinOp::InstanceOf | crate::hir::BinOp::In, _, _) if !by_name_flag => {}
                op => {
                    let defining = matches!(op, Op::CallMethod(_, m, _, _) if matches!(m.as_str(), "defineProperty" | "defineProperties" | "set" | "assign" | "__defineSetter__" | "__defineGetter__"));
                    for_each_operand(op, |x| {
                        if let Some(Op::Const(mir::Const::Str(s))) = def_op(x) {
                            if defining {
                                gw.insert(s.clone());
                            }
                            if keydbg(s) {
                                eprintln!("contract key {s}: a string operand in {}: {:?}", f.name, op);
                            }
                            add_recv(&mut sc.written, s, None);
                        }
                    });
                }
            }
        }
    }
    // (only where a failed check throws, `contract_fail=throw`: with the generic fall-back such a `this` runs the generic body)
    if !on_fail_generic() {
        marked.extend(applied_cls);
    }
    for (k, n) in builtin_reads {
        let w = gw.contains(&n);
        add_recv(&mut sc.read, &k, if w { None } else { Some(&[]) });
    }
    while let Some(c) = marked.pop() {
        if sc.dynamic.insert(c)
            && let Some(p) = parent(g, c)
        {
            marked.push(p);
        }
    }
    sc
        },
    );
    sc.hot = hot;
    sc.lc = lc;
    sc
}

/// Can `this` of function fi (a method with a contract) only be an instance of its class with the class's layout (2026-12-09
/// 21:40Z, third kind: a check that can never fail needs no generic body)? Err: why not. Evaluation only (TSN_V2_CONTRACT_TWO_WHY).
pub(super) fn provable(g: &G, fi: u32) -> Result<(), String> {
    let Some(&c) = g.cls.method_class.get(&fi) else { return Err("not-a-class-method".into()) };
    scan(g, |s| {
        if !s.layout_any.is_empty() {
            return Err(format!("unknown-object: {}", s.layout_any.join("; ")));
        }
        if s.dynamic.contains(&c) {
            return Err("class-dynamic".into());
        }
        let chain = |mut x: u32| {
            let mut v = vec![x];
            while let Some(p) = parent(g, x) {
                if v.len() > 32 {
                    break;
                }
                v.push(p);
                x = p;
            }
            v
        };
        for &d in &s.layout_mut {
            if chain(c).contains(&d) || chain(d).contains(&c) {
                return Err(format!("layout-may-change(class site {d})"));
            }
        }
        Ok(())
    })
}

/// the method `this.m()` reaches from class site c: unique (no subclass of c defines `m` on its prototype)
fn cha(g: &G, c: u32, m: &str) -> Option<u32> {
    if m == "constructor" || scan(g, |s| touches(&s.written, g, s, m, c)) {
        return None;
    }
    // a subclass (statically extending c, at any depth) that defines m
    for (&c2, &(_, p2)) in &g.cls.class {
        if c2 == c || !g.cls.proto_keys.get(&p2).is_some_and(|k| k.contains(m)) {
            continue;
        }
        let mut x = c2;
        for _ in 0..16 {
            match parent(g, x) {
                Some(p) if p == c => return None,
                Some(p) => x = p,
                None => break,
            }
        }
    }
    let mut x = c;
    for _ in 0..16 {
        let &(_, p) = g.cls.class.get(&x)?;
        if g.cls.proto_keys.get(&p).is_some_and(|k| k.contains(m)) {
            if g.cls.accessor_keys.get(&p).is_some_and(|k| k.contains(m)) {
                return None;
            }
            // (as predict.rs `single_callee`: a rest parameter / generator / async function only through the generic entry)
            let t = *g.cls.proto_meth.get(&(p, m.to_string()))?;
            let f = &g.funcs[t as usize];
            return (!f.rest && !is_gen(f) && f.kind == crate::hir::FnKind::Method).then_some(t);
        }
        x = parent(g, x)?;
    }
    None
}

fn plain_key(k: &str) -> bool {
    !k.is_empty() && k != "__proto__" && !is_index_key(k) && k.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_' || b == b'$')
}

/// The contract of function fi, its body's predictions (when on) into `insts` / `pure_loads` / `callee_sigs`.
#[allow(clippy::too_many_arguments)]
/// What a method's body relies on (`analyze`).
pub(super) struct An {
    ct: u32,
    all: Vec<String>,
    n: usize,
    wr: FxHashSet<usize>,
    methods: Vec<(String, DeclId)>,
    slots: Vec<(ValId, u32)>,
    calls: Vec<(ValId, u32)>,
    loads: Vec<ValId>,
    env: FxHashMap<u32, u32>,
    /// direct calls on `this` (contract calls and private methods): their targets
    targets: Vec<u32>,
}

/// TSN_V2_CONTRACT_WHY=<file> (statistics, docs/REPORT-v2assume.md): per method with `this`, whether it got a contract and
/// why not; the `this` accesses it leaves to the generic path
fn why_on() -> bool {
    static W: std::sync::OnceLock<Option<std::sync::Mutex<std::fs::File>>> = std::sync::OnceLock::new();
    W.get_or_init(|| std::env::var("TSN_V2_CONTRACT_WHY").ok().filter(|p| !p.is_empty()).and_then(|p| std::fs::File::create(p).ok()).map(std::sync::Mutex::new)).is_some()
}
fn why(g: &G, fi: u32, r: &str, extra: &str) {
    static W: std::sync::OnceLock<Option<std::sync::Mutex<std::fs::File>>> = std::sync::OnceLock::new();
    if !why_on() {
        return;
    }
    let f = &g.funcs[fi as usize];
    if !f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| matches!(i.op, Op::This)) {
        return;
    }
    let w = W.get_or_init(|| std::env::var("TSN_V2_CONTRACT_WHY").ok().and_then(|p| std::fs::OpenOptions::new().append(true).open(p).ok()).map(std::sync::Mutex::new));
    if let Some(w) = w {
        use std::io::Write;
        let _ = writeln!(w.lock().unwrap(), "{:016x}\t{}\t{}\t{}", f.id.0, f.name, r, extra);
    }
}
/// the first reason `analyze` gives up on fi
fn analyze_why(g: &G, fi: u32) -> &'static str {
    let f = &g.funcs[fi as usize];
    if f.gk != crate::hir::GenKind::None {
        return "generator/async";
    }
    if g.cls.init.contains_key(&fi) {
        return "constructor";
    }
    if scan(g, |s| s.proxy) {
        return "program-uses-proxy";
    }
    let c = match g.cls.method_class.get(&fi) {
        Some(&c) => c,
        None => match priv_method_class(g, fi) {
            Some(c) => c,
            None => return "not-a-class-method",
        },
    };
    let key = scan(g, |s| s.proto_meth_by_fn.get(&fi).cloned());
    if scan(g, |s| s.dynamic.contains(&c)) {
        return "class-dynamic";
    }
    if scan(g, |s| key.as_ref().is_some_and(|k| touches(&s.read, g, s, k, c))) {
        return if scan(g, |s| key.as_ref().is_some_and(|k| matches!(s.read.get(k), Some(None)))) { "method-read-as-value(any)" } else { "method-read-as-value(own)" };
    }
    if scan(g, |s| key.as_ref().is_some_and(|k| touches(&s.written, g, s, k, c))) {
        return if scan(g, |s| key.as_ref().is_some_and(|k| matches!(s.written.get(k), Some(None)))) { "method-written(any)" } else { "method-written(own)" };
    }
    if g.cls.class.get(&c).is_none() {
        return "no-class-site";
    }
    "other"
}

fn analyze(g: &G, fi: u32) -> Option<An> {
    analyze_assumed(g, fi, None, &[])
}

/// `analyze` with the class given by the caller (`Assume`, w-v2ago): fi need not be a method of that class's prototype.
/// `this_class` None: the class fi is a method of. `params`: not used yet (only `this` has contracts).
#[allow(dead_code)]
pub(super) fn analyze_assumed(g: &G, fi: u32, this_class: Option<u32>, _params: &[Option<u32>]) -> Option<An> {
    let f = &g.funcs[fi as usize];
    if f.gk != crate::hir::GenKind::None || g.cls.init.contains_key(&fi) || !f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| matches!(i.op, Op::This)) {
        return None;
    }
    // (a proxy may be any method's `this`: a failed check would throw on legal code)
    if scan(g, |s| s.proxy) {
        return None;
    }
    let c = match (this_class, g.cls.method_class.get(&fi)) {
        (Some(c), _) => c,
        (None, Some(&c)) => c,
        (None, None) => priv_method_class(g, fi)?,
    };
    // (a method read as a value may run on any `this`; a class whose prototype / instances other objects inherit from)
    // (the receivers that matter: those of the class fi is a method of, and of the assumed class when that is another)
    let mc = g.cls.method_class.get(&fi).copied().unwrap_or(c);
    if scan(g, |s| {
        s.dynamic.contains(&c)
            || s.proto_meth_by_fn
                .get(&fi)
                .is_some_and(|k| [c, mc].iter().any(|&x| touches(&s.read, g, s, k, x) || touches(&s.written, g, s, k, x)))
    }) {
        return None;
    }
    let &(ct, _) = g.cls.class.get(&c)?;
    let (all, _) = layout(g, c, 0).unwrap_or_default();
    let this: FxHashSet<ValId> = this_vals(f);
    // (constructors get at least this capacity, `need`, at most CAP_MAX: slots CAP_MAX-1.. are then out of line,
    // lir_contract.rs)
    let cap = if all.len() == CAP_MAX { CAP_MAX } else { all.len() + 1 };
    let mut a = An { ct, all: Vec::new(), n: 0, wr: FxHashSet::default(), methods: Vec::new(), slots: Vec::new(), calls: Vec::new(), loads: Vec::new(), env: FxHashMap::default(), targets: Vec::new() };
    let used: FxHashSet<ValId> = f.blocks.iter().flat_map(|b| b.insts.iter().flat_map(|i| operands(&i.op)).chain(mir::edges(b).into_iter().flat_map(|(_, a)| a.to_vec())).chain(term_uses(&b.term))).collect();
    // private names: the cell site a name operand is loaded from; the method's environment slot holding that cell
    let mut def: FxHashMap<ValId, &Op> = FxHashMap::default();
    let site = |v: ValId| -> Option<u32> {
        let a = g.vals[fi as usize].get(v as usize)?;
        (a.objs.len() == 1 && !a.top && matches!(g.sites[a.objs[0] as usize], SiteKind::Cell)).then(|| a.objs[0])
    };
    for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
        def.insert(i.dst, &i.op);
        if let Op::EnvCell(n) = i.op
            && let Some(c) = site(i.dst)
        {
            a.env.entry(c).or_insert(n);
        }
    }
    let pslot = |x: ValId, set: bool| -> Option<usize> {
        let Some(Op::LoadCell(cv)) = def.get(&x) else { return None };
        let c = site(*cv)?;
        all.iter().position(|k| *k == priv_key(false, c) || (!set && *k == priv_key(true, c)))
    };
    let method = |a: &mut An, k: &str, t: u32| {
        if !a.methods.iter().any(|(m, _)| m == k) {
            a.methods.push((k.to_string(), g.funcs[t as usize].id));
        }
    };
    for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
        match &i.op {
            Op::Class(op @ (mir::ClassOp::PrivGet(_) | mir::ClassOp::PrivSet(_)), xs) if this.contains(&xs[0]) => {
                if let Some(s) = pslot(xs[1], matches!(op, mir::ClassOp::PrivSet(_))).filter(|&s| s + 1 < cap) {
                    a.n = a.n.max(s + 1);
                    if matches!(op, mir::ClassOp::PrivSet(_)) {
                        a.wr.insert(s);
                    }
                    a.slots.push((i.dst, s as u32));
                }
            }
            Op::GetProp(o, k) | Op::SetProp(o, k, _) if this.contains(o) && plain_key(k) => {
                if let Some(s) = all.iter().position(|x| x == k).filter(|&s| s + 1 < cap) {
                    a.n = a.n.max(s + 1);
                    if matches!(i.op, Op::SetProp(..)) {
                        a.wr.insert(s);
                    }
                    a.slots.push((i.dst, s as u32));
                } else if matches!(i.op, Op::GetProp(..)) && !all.contains(k) && !used.contains(&i.dst) && let Some(t) = cha(g, c, k) {
                    // the load of a method whose call was inlined (the inlined copy runs on): pure under the contract
                    method(&mut a, k, t);
                    a.loads.push(i.dst);
                }
            }
            Op::CallMethod(o, k, _, _) if this.contains(o) && plain_key(k) && !all.contains(k) => {
                if let Some(t) = cha(g, c, k) {
                    method(&mut a, k, t);
                    a.calls.push((i.dst, t));
                    a.targets.push(t);
                }
            }
            // `this.#m()`: the private method's function (predict.rs proves it the target)
            Op::Call(fv, t, _) if this.contains(t) => {
                if let Some(x) = g.vals[fi as usize].get(*fv as usize)
                    && let [o] = x.objs.as_slice()
                    && !x.top
                    && let SiteKind::Closure(tf) = g.sites[*o as usize]
                {
                    a.targets.push(tf);
                }
            }
            _ => {}
        }
    }
    a.all = all;
    Some(a)
}

/// The contract of function fi, its body's predictions (when on) into `insts` / `pure_loads` / `callee_sigs`.
pub(super) fn apply(g: &G, fi: u32, insts: &mut BTreeMap<ValId, IPred>, pure_loads: &mut std::collections::BTreeSet<ValId>, callee_sigs: &mut BTreeMap<DeclId, Sig>, sigs: &[Sig], st: &mut Stats) -> Option<Contract> {
    let md = mode();
    if md == 0 {
        return None;
    }
    let f = &g.funcs[fi as usize];
    // (count mode too: it counts what on would do, with the same inline capacity)
    if g.cls.init.contains_key(&fi)
        && let Some(c) = scan(g, |s| s.class_by_ctor.get(&fi).copied())
    {
        let want = (need(g, c) as u32).min(CAP_MAX as u32);
        return (want > f.inst_hint.clamp(4, CAP_MAX as u32)).then(|| Contract { name: f.name.clone(), keys: Vec::new(), writes: Vec::new(), methods: Vec::new(), trusted: Vec::new(), apply: false, cap: Some(want), noinl: Vec::new(), on_fail: OnFail::Throw });
    }
    let assumed = g.assumed.get(&fi);
    let mut a = match assumed {
        Some(x) => analyze_assumed(g, fi, x.this_class, &x.params)?,
        None => {
            // the function's heat (src/heat.rs): the static estimate (a loop may run it / calls it directly), or its hint
            let stat = scan(g, |sc| crate::heat::static_func(sc.hot.contains(&f.id), sc.lc.contains(&f.id)));
            if crate::heat::func(f.id, stat).0 == crate::heat::Heat::Cold {
                why(g, fi, "not-hot", "");
                return None;
            }
            let Some(a) = analyze(g, fi) else {
                why(g, fi, analyze_why(g, fi), "");
                return None;
            };
            a
        }
    };
    if why_on() {
        // the `this` property reads / writes the contract leaves to the generic path: key not in the init prefix / past the inline slots
        let this: FxHashSet<ValId> = this_vals(f);
        let mut miss = Vec::new();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::GetProp(o, k) | Op::SetProp(o, k, _) = &i.op
                && this.contains(o)
                && !a.slots.iter().any(|(v, _)| *v == i.dst)
                && !a.loads.contains(&i.dst)
            {
                miss.push(format!("{}{}", k, if a.all.contains(k) { "(cap)" } else { "(not-in-prefix)" }));
            }
        }
        why(g, fi, if a.slots.is_empty() && a.calls.is_empty() && a.loads.is_empty() { "nothing-to-prove" } else { "applied" }, &miss.join(" "));
    }
    if a.slots.is_empty() && a.calls.is_empty() && a.loads.is_empty() {
        return None;
    }
    // callees on the same `this` whose own check this one can make (their layout is a prefix of ours): they are called past
    // their check (lir_contract.rs `finish`: new.target TSN2_TRUE), this check covers their keys and methods too
    // (every callee reachable through such calls is covered: a trusted callee trusts its own callees in turn)
    let mut trusted: Vec<DeclId> = Vec::new();
    if md == 1 {
        let direct: FxHashSet<u32> = a.targets.iter().copied().collect();
        let mut stack = std::mem::take(&mut a.targets);
        let mut seen: FxHashSet<u32> = [fi].into_iter().collect();
        while let Some(t) = stack.pop() {
            if !seen.insert(t) {
                continue;
            }
            let tf = &g.funcs[t as usize];
            if tf.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| matches!(i.op, Op::NewTarget)) {
                continue;
            }
            let Some(b) = analyze(g, t) else { continue };
            if b.slots.is_empty() && b.calls.is_empty() && b.loads.is_empty() || b.n > a.all.len() || b.all[..b.n] != a.all[..b.n] {
                continue;
            }
            a.n = a.n.max(b.n);
            a.wr.extend(b.wr);
            for (k, d) in b.methods {
                if !a.methods.iter().any(|(m, _)| *m == k) {
                    a.methods.push((k, d));
                }
            }
            if direct.contains(&t) {
                trusted.push(tf.id);
            }
            stack.extend(b.targets);
        }
    }
    let apply = md == 1;
    let d = g.funcs[a.ct as usize].id;
    let mut noinl: Vec<ValId> = Vec::new();
    // static heat of a call: its block's loop depth, plus one when a loop calls this function directly
    let heat: FxHashMap<ValId, u32> = if apply && !a.calls.is_empty() {
        let d = super::hot::loop_depth(f);
        let lc = scan(g, |sc| sc.lc.contains(&f.id)) as u32;
        f.blocks.iter().zip(d).flat_map(|(b, d)| b.insts.iter().map(move |i| (i.dst, d + lc))).collect()
    } else {
        FxHashMap::default()
    };
    if apply {
        for &(v, s) in &a.slots {
            insts.insert(v, IPred::InstSlot(d, s, true));
            st.slot += 1;
        }
        for &(v, t) in &a.calls {
            let td = g.funcs[t as usize].id;
            if size(&g.funcs[t as usize]) > inline_max(crate::heat::adjust(f.id, heat.get(&v).copied().unwrap_or(0))) {
                noinl.push(v);
            }
            insts.insert(v, IPred::Direct(td));
            callee_sigs.insert(td, sigs[t as usize].clone());
            if g.funcs[t as usize].ncaptures == 0 {
                pure_loads.insert(v);
            }
            st.direct += 1;
        }
        pure_loads.extend(a.loads.iter().copied());
    }
    let cname = &g.funcs[a.ct as usize].name;
    // (private names for lir_contract.rs: "\u{1}<environment slot>" / "\u{1}" when the method does not capture the cell)
    let keys = a.all[..a.n]
        .iter()
        .map(|k| match k.strip_prefix(['\u{1}', '\u{2}']).and_then(|x| x.parse::<u32>().ok()) {
            Some(c) => format!("\u{1}{}", a.env.get(&c).map_or(String::new(), |e| e.to_string())),
            None => k.clone(),
        })
        .collect();
    Some(Contract { name: format!("{cname}.{}", f.name), keys, writes: (0..a.n).map(|i| a.wr.contains(&i)).collect(), methods: a.methods, trusted, apply, cap: None, noinl, on_fail: assumed.map_or(OnFail::Throw, |a| a.on_fail) })
}

/// The values of f that are its `this`: `Op::This`, and what a destructuring of it checks (`const { a, b } = this`:
/// RequireObjectCoercible(this) is `this` itself when it does not throw, and a method with a `this` contract has an object)
pub(super) fn this_vals(f: &mir::Func) -> FxHashSet<ValId> {
    let mut this: FxHashSet<ValId> = f.blocks.iter().flat_map(|b| b.insts.iter()).filter(|i| matches!(i.op, Op::This)).map(|i| i.dst).collect();
    if this.is_empty() {
        return this;
    }
    loop {
        let n = this.len();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::Prim(crate::hir::Prim::RequireObjectCoercible, xs) = &i.op
                && xs.len() == 1
                && this.contains(&xs[0])
            {
                this.insert(i.dst);
            }
        }
        if this.len() == n {
            return this;
        }
    }
}

fn term_uses(t: &Term) -> Vec<ValId> {
    match t {
        Term::Branch(c, ..) => vec![*c],
        Term::Return(x) | Term::Yield { val: x, .. } | Term::Await { val: x, .. } | Term::Throw(x, ..) => vec![*x],
        _ => Vec::new(),
    }
}

/// a private method (`#m() {}`): the class whose constructor adds it (PrivAdd { method: true } of exactly this function)
fn priv_method_class(g: &G, fi: u32) -> Option<u32> {
    scan(g, |s| s.priv_method_class.get(&fi).copied())
}

/// The largest inline capacity of an instance (rt/tsn2_class.h tsn2_inst_cap; tsn2_contract.h, lir_contract.rs rely
/// on it: slots CAP_MAX-1.. of an overflowed instance are out of line).
pub const CAP_MAX: usize = 64;

/// The largest contract callee MIR inlining copies (inline.rs `size`: instructions + blocks) at a call of static heat `h`
/// (loop depth of the call + 1 when a loop calls the caller directly): 12 (accessors, small helpers) at heat 0, doubled per
/// unit of heat up to inline.rs's own MAX_CALLEE. `TSN_V2_CONTRACT_INL=flat`: 12 everywhere (before 12-09);
/// `=b0/b1/b2` (or `contract_inl=` in TSN_V2_OPT): the three budgets (heat 2 and more use b2).
fn inline_max(h: u32) -> usize {
    static B: std::sync::OnceLock<[usize; 3]> = std::sync::OnceLock::new();
    let b = B.get_or_init(|| {
        let opt = std::env::var("TSN_V2_OPT").unwrap_or_default();
        let v = std::env::var("TSN_V2_CONTRACT_INL").ok().or_else(|| opt.split(',').find_map(|t| t.trim().strip_prefix("contract_inl=").map(str::to_string)));
        match v.as_deref() {
            Some("flat") => [12, 12, 12],
            Some(x) => {
                let n: Vec<usize> = x.split(['/', ':']).filter_map(|t| t.trim().parse().ok()).collect();
                if n.len() == 3 { [n[0], n[1], n[2]] } else { [12, 24, 48] }
            }
            None => [12, 24, 48],
        }
    });
    b[(h as usize).min(2)]
}

pub(super) fn size(f: &mir::Func) -> usize {
    f.blocks.iter().map(|b| b.insts.iter().filter(|i| !matches!(i.op, Op::TypeChk(..))).count() + 1).sum()
}

/// Is the call at `v` a contract call that stays a call (`Contract::noinl`)?
pub fn no_inline(p: Option<&FuncPred>, v: ValId) -> bool {
    p.and_then(|p| p.contract.as_ref()).is_some_and(|c| c.noinl.contains(&v))
}

//! Predictions for the JS built-ins written in TypeScript (lib/js/array.ts, w-v2inl).
//!
//! - The method table: the object a bootstrap module passes to the native `__tsn2_js_install_array` (an object literal of
//!   methods, held in a module variable) names the function behind each Array.prototype key. Found in MIR, no analysis.
//! - [[Get]] of such a key on an array site gives the method's closure site; calling it (by `CallMethod` or by `Call`) is
//!   modeled by what the method does — which callbacks it calls with which values, what it returns (`array_model`) —
//!   never by analyzing its body with the receiver (its body is shared by every caller, and its parameters are unknown since
//!   the methods escape into Array.prototype). Like the C natives' models before, this assumes the program does not replace
//!   these Array.prototype members; the code that relies on the target being the lib function checks it at run time
//!   (inline.rs: guarded inlining compares the loaded method with the lib function).
//! - The natives those methods use (`__tsn2_js_*`, rt/tsn2_js.h) are modeled precisely on array sites (no escape, no
//!   user code), conservatively on anything else.
use super::*;

/// The methods a bootstrap module installs on Array.prototype.
#[derive(Default, Clone)]
pub struct LibTable {
    /// key → (function index, closure site)
    pub by_key: FxHashMap<String, (u32, u32)>,
    /// function index → key
    pub by_func: FxHashMap<u32, String>,
    /// the module variable holding the methods object (what guarded inlining compares with)
    pub holder: Option<DeclId>,
    /// key → function index, kept even when the program may write Array.prototype: guarded inlining (IPred::ProtoG)
    /// compares the loaded method's code with the function's at run time, so it needs no model
    pub guarded: FxHashMap<String, u32>,
}

/// Find the install call and its methods (after the sites are numbered).
pub(super) fn lib_table(funcs: &[mir::Func], fidx: &FxHashMap<DeclId, u32>, site_at: &FxHashMap<(u32, ValId), u32>) -> LibTable {
    let mut t = LibTable::default();
    for (fi, f) in funcs.iter().enumerate() {
        let mut def: FxHashMap<ValId, &Op> = FxHashMap::default();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            def.insert(i.dst, &i.op);
        }
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            let Op::Native(n, xs) = &i.op else { continue };
            if n != "__tsn2_js_install_array" || xs.is_empty() {
                continue;
            }
            // the methods object: a literal, or a module variable stored with one in this function
            let (obj, holder) = match def.get(&xs[0]) {
                Some(Op::LoadModVar(d)) => {
                    let stored = f.blocks.iter().flat_map(|b| b.insts.iter()).find_map(|j| match &j.op {
                        Op::StoreModVar(d2, v) if d2 == d => Some(*v),
                        _ => None,
                    });
                    (stored, Some(*d))
                }
                Some(Op::NewObj(..)) => (Some(xs[0]), None),
                _ => (None, None),
            };
            let Some(Op::NewObj(keys, vals)) = obj.and_then(|o| def.get(&o)) else { continue };
            for (k, v) in keys.iter().zip(vals) {
                if let Some(Op::MakeClosure(d, cells)) = def.get(v)
                    && cells.is_empty()
                    && let Some(&tf) = fidx.get(d)
                    && let Some(&s) = site_at.get(&(fi as u32, *v))
                {
                    t.by_key.insert(k.clone(), (tf, s));
                    t.by_func.insert(tf, k.clone());
                }
            }
            t.holder = holder;
        }
    }
    t.guarded = t.by_key.iter().map(|(k, &(f, _))| (k.clone(), f)).collect();
    if !t.by_key.is_empty() && may_write_array_proto(funcs).inspect(|w| if std::env::var_os("TSN_V2_LIB_WHY").is_some() { eprintln!("lib model off: {w}") }).is_some() {
        // the program may replace Array.prototype members: no model (calls of these keys are ordinary unknown calls)
        return LibTable { guarded: t.guarded, ..LibTable::default() };
    }
    t
}

/// Keys of Array.prototype and of Object.prototype (what an array may inherit and the built-ins read).
const ARRAY_PROTO_KEYS: &[&str] = &[
    "at", "concat", "copyWithin", "entries", "every", "fill", "filter", "find", "findIndex", "findLast", "findLastIndex", "flat",
    "flatMap", "forEach", "includes", "indexOf", "join", "keys", "lastIndexOf", "length", "map", "pop", "push", "reduce",
    "reduceRight", "reverse", "shift", "slice", "some", "sort", "splice", "toReversed", "toSorted", "toSpliced", "unshift",
    "values", "with",
];

/// A property written to what may be Array.prototype that no array operation reads: a string key that is no index and
/// no member of Array.prototype or Object.prototype (`BYTES_PER_ELEMENT` on a typed array prototype)
fn harmless_key(k: &str) -> bool {
    !k.is_empty() && !k.bytes().all(|b| b.is_ascii_digit()) && !ARRAY_PROTO_KEYS.contains(&k) && !OBJ_PROTO_KEYS.contains(&k) && !k.starts_with("__")
}

/// May the program write Array.prototype (so that `arr.map` may not be the lib's map)? Some(why: TSN_V2_LIB_WHY prints
/// it). Conservative and syntactic: Some when Array.prototype (or a `.prototype` of something not known to be a user function) is used other than by reading
/// its members (compared, the prototype `Object.create` gives a new object, a `harmless_key` written), when `Array` itself is used other than by
/// reading / calling / constructing / extending it, or when the program names `__proto__` or `setPrototypeOf` at all, or
/// `getPrototypeOf` other than as `Object.getPrototypeOf(x)` / `Reflect.getPrototypeOf(x)` (whose result is such a
/// prototype). None means the members keep their initial values (the lib's), which is what the method model and the
/// guard-free parts of the predictions assume.
fn may_write_array_proto(funcs: &[mir::Func]) -> Option<String> {
    const PROTO_READS: &[&str] = &["hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toString", "toLocaleString", "valueOf"];
    // module variables that only ever hold classes of the program (a class declaration's binding): their `.prototype` is
    // the class's own
    let mut class_vars: FxHashSet<DeclId> = FxHashSet::default();
    let mut other_vars: FxHashSet<DeclId> = FxHashSet::default();
    for f in funcs {
        let def: FxHashMap<ValId, &Op> = f.blocks.iter().flat_map(|b| b.insts.iter()).map(|i| (i.dst, &i.op)).collect();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            if let Op::StoreModVar(d, v) = &i.op {
                if matches!(def.get(v), Some(Op::Class(mir::ClassOp::MakeClass { .. }, _))) {
                    class_vars.insert(*d);
                } else {
                    other_vars.insert(*d);
                }
            }
        }
    }
    class_vars.retain(|d| !other_vars.contains(d));
    for f in funcs {
        let mut def: FxHashMap<ValId, &Op> = FxHashMap::default();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            def.insert(i.dst, &i.op);
        }
        let key_hit = |k: &str| matches!(k, "__proto__" | "getPrototypeOf" | "setPrototypeOf");
        // watched values: `Array` (true) and prototypes that may be Array.prototype (false)
        let mut watched: Vec<(ValId, bool)> = Vec::new();
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                // (`Object.getPrototypeOf(x)` / `Reflect.getPrototypeOf(x)`: reads a prototype, which may be Array.prototype)
                Op::CallMethod(o, k, a, _) if k == "getPrototypeOf" && a.len() == 1 && matches!(def.get(o), Some(Op::Global(n)) if n == "Object" || n == "Reflect") => watched.push((i.dst, false)),
                Op::GetProp(_, k) | Op::SetProp(_, k, _) | Op::CallMethod(_, k, _, _) if key_hit(k) => return Some(format!("{} in {}", k, f.name)),
                Op::NewObj(ks, _) if ks.iter().any(|k| key_hit(k)) => return Some(format!("a literal key in {}", f.name)),
                Op::Global(n) if n == "Array" => watched.push((i.dst, true)),
                Op::GetProp(_, k) if k == "Array" => watched.push((i.dst, true)),
                Op::GetProp(o, k) if k == "prototype" => match def.get(o) {
                    Some(Op::Global(n)) if n != "Array" => {}
                    // (a function or class of the program: its own new prototype)
                    Some(Op::FuncObj(_) | Op::MakeClosure(..) | Op::Class(mir::ClassOp::MakeClass { .. }, _)) => {}
                    Some(Op::LoadModVar(d)) if class_vars.contains(d) => {}
                    _ => watched.push((i.dst, false)),
                },
                _ => {}
            }
        }
        for &(w, is_ctor) in &watched {
            for b in &f.blocks {
                for i in &b.insts {
                    if !operands(&i.op).contains(&w) {
                        continue;
                    }
                    let ok = match &i.op {
                        Op::GetProp(o, _) | Op::LoadMethod(o, _) => *o == w,
                        // (`super.k` with it the home object: a read of its prototype's k)
                        Op::Class(mir::ClassOp::GetSuper, xs) => xs.first() == Some(&w) && !xs[1..].contains(&w),
                        // (a property no array reads: `p.k = v`, `Object.defineProperty(p, k, d)`)
                        Op::SetProp(o, k, v) => *o == w && *v != w && harmless_key(k),
                        Op::CallMethod(o, k, a, _)
                            if k == "defineProperty" && matches!(def.get(o), Some(Op::Global(n)) if n == "Object") && a.len() == 3 && a[0] == w && !a[1..].contains(&w) =>
                        {
                            match def.get(&a[1]) {
                                Some(Op::Const(mir::Const::Str(k))) => harmless_key(k),
                                Some(Op::GetProp(g, k)) => k == "toStringTag" && matches!(def.get(g), Some(Op::Global(n)) if n == "Symbol"),
                                _ => false,
                            }
                        }
                        // (`Object.create(p, descriptors)`: a new object that inherits from it; nothing is written to it)
                        Op::CallMethod(o, k, a, _) if k == "create" && matches!(def.get(o), Some(Op::Global(n)) if n == "Object") && a.first() == Some(&w) && !a[1..].contains(&w) => true,
                        Op::CallMethod(o, k, a, _) => *o == w && !a.contains(&w) && (is_ctor || PROTO_READS.contains(&k.as_str())),
                        Op::Construct(c, a, _, _) => is_ctor && *c == w && !a.contains(&w),
                        // (`class X extends Array`: a new prototype that inherits from Array.prototype)
                        Op::Class(mir::ClassOp::MakeClass { derived: true }, xs) => is_ctor && xs.get(1) == Some(&w) && xs[0] != w && !xs[2..].contains(&w),
                        Op::Call(c, _, a) => is_ctor && *c == w && !a.contains(&w),
                        Op::Bin(..) | Op::Unary(..) | Op::Truthy(_) => true,
                        _ => false,
                    };
                    if !ok {
                        return Some(format!("{:?} of v{w} = {:?} in {} ({})", i.op, def.get(&w), f.name, f.locs.first().map(|l| l.url.as_str()).unwrap_or("")));
                    }
                }
                let leaks = match &b.term {
                    Term::Return(v) | Term::Throw(v, _, _) => *v == w,
                    Term::Jump(_, a) => a.contains(&w),
                    Term::Branch(_, _, ta, _, ea) => ta.contains(&w) || ea.contains(&w),
                    _ => false,
                };
                if leaks {
                    return Some(format!("v{w} leaves by {:?} in {}", b.term, f.name));
                }
            }
        }
    }
    None
}

/// Keys whose call is modeled by `array_model`.
const MODELED: &[&str] = &["map", "filter", "forEach", "reduce", "reduceRight", "find", "findIndex", "findLast", "findLastIndex", "some", "every", "flatMap"];

impl G<'_> {
    /// [[Get]] of a non-index key on an array site, when the array has no own property of that name: the installed lib
    /// method's closure, else unknown (Array.prototype / Object.prototype members).
    pub(super) fn lib_proto_get(&self, k: &str) -> AV {
        match self.lib.by_key.get(k) {
            Some(&(_, s)) => AV::site(s),
            None => AV::top(),
        }
    }

    /// A call of the closure of lib function `f` (None: not a lib method): modeled on array receivers.
    pub(super) fn lib_call(&mut self, fi: u32, dst: ValId, f: u32, args: &[AV], this: &AV) -> Option<AV> {
        let k = self.lib.by_func.get(&f)?.clone();
        if !MODELED.contains(&k.as_str()) {
            return None;
        }
        // (undefined / null as well: `entries?.find(cb)` passes the maybe-undefined value, and the method throws on it)
        let arrays = !this.top && this.prim & !(P_UNDEF | P_NULL) == 0 && !this.objs.is_empty() && this.objs.iter().all(|&s| matches!(self.sites[s as usize], SiteKind::Arr) && !self.esc[s as usize]);
        if !arrays {
            for a in args {
                self.escape(a);
            }
            self.escape(this);
            return Some(AV::top());
        }
        let mut r = AV::default();
        for &s in &this.objs.clone() {
            let x = self.array_model(fi, dst, s, &k, args);
            r.join(&x);
        }
        Some(r)
    }

    /// What Array.prototype.<k> (lib/js/array.ts) does on array site `s`; None for other keys.
    pub(super) fn array_model(&mut self, fi: u32, dst: ValId, s: u32, k: &str, args: &[AV]) -> AV {
        let this = AV::site(s);
        let arg = |i: usize| args.get(i).cloned().unwrap_or(AV::prim(P_UNDEF));
        let idx = AV::num(Range::U32);
        let mut e = self.read(NK::Elem(s));
        let result_site = |g: &mut G| -> Option<u32> { g.site_at.get(&(fi, dst)).copied() };
        match k {
            "forEach" | "map" | "filter" | "some" | "every" | "flatMap" => {
                let r = self.call_value(&arg(0), &[e.clone(), idx, this], &arg(1));
                match k {
                    "forEach" => AV::prim(P_UNDEF),
                    "some" | "every" => AV::prim(P_BOOL),
                    _ => {
                        let Some(d) = result_site(self) else { return AV::top() };
                        match k {
                            "map" => self.flow(NK::Elem(d), &r),
                            "filter" => self.flow(NK::Elem(d), &e),
                            _ => {
                                // flatMap: arrays the callback returns are flattened one level
                                let mut x = AV { prim: r.prim, num: r.num, top: r.top, ..AV::default() };
                                for &o in &r.objs {
                                    if matches!(self.sites[o as usize], SiteKind::Arr) {
                                        let el = self.read(NK::Elem(o));
                                        x.join(&el);
                                        x.join(&AV::prim(P_UNDEF));
                                    } else {
                                        x.join(&AV::site(o));
                                    }
                                }
                                self.flow(NK::Elem(d), &x);
                            }
                        }
                        AV::site(d)
                    }
                }
            }
            "find" | "findLast" | "findIndex" | "findLastIndex" => {
                // every index is visited: holes read as undefined
                e.join(&AV::prim(P_UNDEF));
                self.call_value(&arg(0), &[e.clone(), idx, this], &arg(1));
                if k.ends_with("Index") { AV::num(Range::new(-1.0, 4294967294.0)) } else { e }
            }
            "reduce" | "reduceRight" => {
                let mut acc = self.vals[fi as usize][dst as usize].clone();
                if args.len() >= 2 {
                    acc.join(&args[1]);
                } else {
                    acc.join(&e);
                }
                let r = self.call_value(&arg(0), &[acc.clone(), e, idx, this], &AV::prim(P_UNDEF));
                acc.join(&r);
                acc
            }
            _ => AV::top(),
        }
    }

    /// The natives of lib/js (rt/tsn2_js.h); None for other natives.
    pub(super) fn lib_native(&mut self, fi: u32, dst: ValId, n: &str, xs: &[AV]) -> Option<AV> {
        let arg = |i: usize| xs.get(i).cloned().unwrap_or(AV::prim(P_UNDEF));
        let arrays = |g: &G, a: &AV| !a.top && a.prim == 0 && !a.objs.is_empty() && a.objs.iter().all(|&s| matches!(g.sites[s as usize], SiteKind::Arr) && !g.esc[s as usize]);
        if n.starts_with(crate::inline::FNIS) || n.starts_with(crate::mir_yieldstar::GENIS) {
            return Some(AV::prim(P_BOOL));
        }
        Some(match n {
            // ToObject of `this` (null / undefined throw; objects as they are)
            "__tsn2_js_this" => arg(0),
            "__tsn2_js_len" => {
                let o = arg(0);
                if arrays(self, &o) {
                    AV::num(Range::U32)
                } else {
                    self.escape(&o); // a `length` getter / valueOf may run
                    AV::num(Range::ANY)
                }
            }
            "__tsn2_js_has" => {
                let o = arg(0);
                if !arrays(self, &o) {
                    self.escape(&o); // a proxy's `has` trap may run
                }
                AV::prim(P_BOOL)
            }
            "__tsn2_js_is_array" => AV::prim(P_BOOL),
            "__tsn2_js_not_callable" | "__tsn2_js_reduce_empty" => AV::prim(P_UNDEF),
            "__tsn2_js_species_create" => {
                let o = arg(0);
                let s = self.site_at.get(&(fi, dst)).copied();
                let mut r = s.map(AV::site).unwrap_or_else(AV::top);
                let ck = self.key("constructor");
                let own_ctor = o.objs.iter().any(|&x| self.nid.get(&NK::Field(x, ck)).is_some_and(|&nn| !self.nodes[nn as usize].is_empty()));
                if !arrays(self, &o) || own_ctor {
                    // `constructor` / Symbol.species may be user code making any object
                    self.escape(&o);
                    r.join(&AV::top());
                }
                r
            }
            "__tsn2_js_define" => {
                let (a, v) = (arg(0), arg(2));
                if arrays(self, &a) {
                    for &s in &a.objs {
                        self.flow(NK::Elem(s), &v);
                    }
                } else {
                    self.escape(&a);
                    self.escape(&v);
                }
                AV::prim(P_UNDEF)
            }
            _ => return None,
        })
    }
}

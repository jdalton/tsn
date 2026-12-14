//! Sharper "built-in prototypes" facts (`NK::Inh`, predict.rs): which writes to an unknown receiver may have put keys on
//! Object.prototype (or on any built-in), so that one such write does not make every key of every built-in unknown.
//! - `Object.defineProperty(t, k, d)` with t unknown and k a constant string or a well-known symbol: key k only, maybe as an
//!   accessor or read-only (`INH_ACC_BIT`; `INH_ACC`: some key is), not "any key" (`INH_ALL`);
//! - `o[i] = v` with o unknown and i a number: number-string keys only (`INH_NUM`);
//! - `o[k]` read from an unknown object leaks a definer (`INH_LEAK`) only when the value read may be called (`read_inert`)
//!   and k may be a defining built-in's name
//!   (`may_name_definer`): not a well-known symbol of the intact global Symbol, not `n + x` / `x + n` of a number n (a
//!   string that starts or ends with a number's text), not a constant of another name; `o[Symbol.x] = v` writes the
//!   pseudo key `@@x`.
//! - `Object.defineProperty(globalThis, k, d)` with an unknown k: any global name (`INH_GLOBAL`, read by `global_intact`),
//!   no key of Object.prototype; in lib code, the names of src/nodelib.rs GLOBALS (what the runtime's modules define).
//! A symbol-keyed property of Object.prototype changes no string-keyed [[Get]]; the readers that care about any
//! accessor (`objproto_acc`) read `INH_ACC`.
use super::*;

/// The well-known symbols (properties of the Symbol constructor: non-writable, non-configurable).
pub(super) const WELL_KNOWN: &[&str] = &[
    "asyncIterator", "hasInstance", "isConcatSpreadable", "iterator", "match", "matchAll", "replace", "search", "species", "split", "toPrimitive",
    "toStringTag", "unscopables", "dispose", "asyncDispose",
];

/// a property name some number converts to ("1", "-0" is "0", "1e+21", "NaN", "Infinity", "-Infinity", "1.5")
pub(super) fn num_like(k: &str) -> bool {
    k.parse::<f64>().is_ok()
}
/// a name `n + x` or `x + n` may be for a number n: it begins or ends with a number's text (a digit, `-`, `.`, NaN, Infinity)
pub(super) fn num_text(k: &str) -> bool {
    let b = k.as_bytes();
    let (first, last) = (b.first().copied().unwrap_or(b' '), b.last().copied().unwrap_or(b' '));
    first.is_ascii_digit() || first == b'-' || first == b'.' || last.is_ascii_digit() || k.starts_with("NaN") || k.starts_with("Infinity") || k.ends_with("NaN") || k.ends_with("Infinity")
}

/// Whole-program indices for `predict_inh.rs`, built lazily once per solve (and reset after inlining):
/// eliminates O(program_size) scans in `const_strs`, `proto_src(LoadModVar)`, and `val_escapes(StoreModVar)`.
pub(super) struct InhIndex {
    pub mod_stores: FxHashMap<DeclId, Vec<(u32, ValId)>>,
    pub mod_loads: FxHashMap<DeclId, Vec<(u32, ValId)>>,
    pub func_escaped_ref: FxHashSet<DeclId>,
    pub call_directs: FxHashMap<DeclId, Vec<(u32, ValId)>>,
}

impl InhIndex {
    pub(super) fn build(funcs: &[mir::Func]) -> Self {
        let mut mod_stores: FxHashMap<DeclId, Vec<(u32, ValId)>> = FxHashMap::default();
        let mut mod_loads: FxHashMap<DeclId, Vec<(u32, ValId)>> = FxHashMap::default();
        let mut func_escaped_ref: FxHashSet<DeclId> = FxHashSet::default();
        let mut call_directs: FxHashMap<DeclId, Vec<(u32, ValId)>> = FxHashMap::default();
        for (gi, g) in funcs.iter().enumerate() {
            let gi = gi as u32;
            for b in &g.blocks {
                for i in &b.insts {
                    match &i.op {
                        Op::StoreModVar(d, y) => mod_stores.entry(*d).or_default().push((gi, *y)),
                        Op::LoadModVar(d) => mod_loads.entry(*d).or_default().push((gi, i.dst)),
                        Op::CallDirect(d, _) => call_directs.entry(*d).or_default().push((gi, i.dst)),
                        Op::MakeClosure(d, _) | Op::FuncObj(d) => {
                            func_escaped_ref.insert(*d);
                        }
                        _ => {}
                    }
                }
            }
        }
        Self { mod_stores, mod_loads, func_escaped_ref, call_directs }
    }
}

impl G<'_> {
    /// the constant strings value `v` of function `fi` may be: a constant, or a parameter of a function that is only
    /// called directly (`f(...)`, not escaped, never made a value) with constants there (depth 1)
    pub(super) fn const_strs(&mut self, fi: u32, v: ValId) -> Option<Vec<String>> {
        if let Some(s) = self.const_str(fi, v) {
            return Some(vec![s]);
        }
        let p = self.def_inst(fi, v).and_then(|i| match i.op {
            Op::Param(p) => Some(p),
            _ => None,
        })?;
        if self.fn_esc[fi as usize] {
            return None;
        }
        if let Some(r) = self.param_strs.get(&(fi, p)) {
            return r.clone();
        }
        let id = self.funcs[fi as usize].id;
        let idx = self.inh_idx.get_or_init(|| InhIndex::build(self.funcs));
        let mut out: Option<Vec<String>> = if idx.func_escaped_ref.contains(&id) {
            None
        } else {
            let mut acc = Vec::new();
            let mut ok = true;
            if let Some(sites) = idx.call_directs.get(&id) {
                for &(gi, dst) in sites {
                    let arg = self.def_inst(gi, dst).and_then(|i| match &i.op {
                        Op::CallDirect(_, args) => args.get(p as usize).copied(),
                        _ => None,
                    });
                    match arg.and_then(|a| self.const_str(gi, a)) {
                        Some(s) => acc.push(s),
                        None => {
                            ok = false;
                            break;
                        }
                    }
                }
            }
            ok.then_some(acc)
        };
        let out = out.take().filter(|v| !v.is_empty()).map(|mut v| {
            v.sort();
            v.dedup();
            v
        });
        self.param_strs.insert((fi, p), out.clone());
        out
    }
    /// `Reflect` read here (value `v` of function `fi`) is only ever the receiver of `Reflect.k(...)`
    pub(super) fn reflect_receiver_only(&self, fi: u32, v: ValId) -> bool {
        let f = &self.funcs[fi as usize];
        f.blocks.iter().flat_map(|b| b.insts.iter()).all(|i| match &i.op {
            Op::CallMethod(o, _, args, _) => !args.contains(&v) || *o == v && !args.contains(&v),
            Op::LoadMethod(..) => true,
            op => !operands(op).contains(&v),
        }) && f.blocks.iter().all(|b| match &b.term {
            mir::Term::Branch(c, _, xs, _, ys) => *c != v && !xs.contains(&v) && !ys.contains(&v),
            mir::Term::Jump(_, xs) => !xs.contains(&v),
            mir::Term::Return(x) | mir::Term::Throw(x, ..) | mir::Term::Yield { val: x, .. } | mir::Term::Await { val: x, .. } => *x != v,
            mir::Term::Unreachable => true,
        })
    }
    /// the receiver `o` (function `fi`) of `o.set(...)` may be the Reflect object: read from the global here, or Reflect
    /// went anywhere as a value (`INH_REFLECT`), or an unknown read may have found it by name (`INH_LEAK`, `o[k]`)
    pub(super) fn may_be_reflect(&mut self, fi: u32, o: ValId) -> bool {
        let direct = self.def_inst(fi, o).is_some_and(|i| match &i.op {
            Op::Global(n) => n == "Reflect",
            Op::GetProp(_, k) => k == "Reflect",
            _ => false,
        });
        direct || !self.read(NK::Inh(INH_REFLECT)).is_empty() || !self.read(NK::Inh(INH_LEAK)).is_empty()
    }
    /// the key `v` of `o[v] = x` on an unknown o: Some("") when its name begins or ends with a number's text (a number, `n +
    /// x`, `x + n`, through block parameters), Some("@@s") for a well-known symbol, None otherwise
    pub(super) fn key_class(&mut self, fi: u32, v: ValId) -> Option<String> {
        if let Some(w) = self.wk_symbol(fi, v) {
            return Some(format!("@@{w}"));
        }
        let mut seen = FxHashSet::default();
        self.num_key_in(fi, v, &mut seen).then(String::new)
    }
    fn num_key_in(&mut self, fi: u32, v: ValId, seen: &mut FxHashSet<ValId>) -> bool {
        if !seen.insert(v) {
            return true; // (a cycle of block parameters: the other inputs decide)
        }
        if seen.len() > 32 {
            return false;
        }
        let a = &self.vals[fi as usize][v as usize];
        if a.only_num() {
            return true;
        }
        let f = &self.funcs[fi as usize];
        if let Some(bi) = f.blocks.iter().position(|b| b.params.contains(&v)) {
            let j = f.blocks[bi].params.iter().position(|&p| p == v).unwrap();
            let mut ins = Vec::new();
            for b in &f.blocks {
                match &b.term {
                    mir::Term::Jump(t, xs) if *t as usize == bi => ins.push(xs.get(j).copied()),
                    mir::Term::Branch(_, t, xs, e, ys) => {
                        if *t as usize == bi {
                            ins.push(xs.get(j).copied());
                        }
                        if *e as usize == bi {
                            ins.push(ys.get(j).copied());
                        }
                    }
                    _ => {}
                }
            }
            return !ins.is_empty() && ins.into_iter().all(|x| x.is_some_and(|x| self.num_key_in(fi, x, seen)));
        }
        match f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).map(|i| i.op.clone()) {
            Some(Op::Bin(BinOp::Add, x, y)) => self.vals[fi as usize][x as usize].only_num() || self.vals[fi as usize][y as usize].only_num(),
            _ => false,
        }
    }
    /// every use of `v` (function `fi`) is an operator's operand or a branch condition: a function read into `v` is
    /// never called (ToPrimitive of a function calls its valueOf / toString, not the function)
    pub(super) fn read_inert(&self, fi: u32, v: ValId) -> bool {
        let f = &self.funcs[fi as usize];
        let ops_ok = f.blocks.iter().flat_map(|b| b.insts.iter()).all(|i| {
            matches!(i.op, Op::Unary(..) | Op::Bin(..) | Op::Truthy(_) | Op::ToNum(_) | Op::ToStr(_) | Op::IsNullish(_)) || !operands(&i.op).contains(&v)
        });
        ops_ok
            && f.blocks.iter().all(|b| match &b.term {
                mir::Term::Branch(_, _, xs, _, ys) => !xs.contains(&v) && !ys.contains(&v),
                mir::Term::Jump(_, xs) => !xs.contains(&v),
                mir::Term::Return(x) | mir::Term::Throw(x, ..) | mir::Term::Yield { val: x, .. } | mir::Term::Await { val: x, .. } => *x != v,
                mir::Term::Unreachable => true,
            })
    }
    /// `o[v]` (function `fi`) may read a defining built-in (DEFINERS) by its name
    pub(super) fn may_name_definer(&mut self, fi: u32, v: ValId) -> bool {
        let mut seen = FxHashSet::default();
        self.may_name_in(fi, v, DEFINERS, &mut seen)
    }
    /// value `v` of function `fi` may be a string in `names` (as `may_name_definer`)
    pub(super) fn may_name(&mut self, fi: u32, v: ValId, names: &[&str]) -> bool {
        let mut seen = FxHashSet::default();
        self.may_name_in(fi, v, names, &mut seen)
    }
    fn may_name_in(&mut self, fi: u32, v: ValId, names: &[&str], seen: &mut FxHashSet<ValId>) -> bool {
        if !seen.insert(v) {
            return false; // (a cycle of block parameters: the other inputs decide)
        }
        if seen.len() > 32 {
            return true;
        }
        let a = &self.vals[fi as usize][v as usize];
        if !a.top && a.prim & P_STR == 0 && a.objs.is_empty() {
            return false;
        }
        let f = &self.funcs[fi as usize];
        // a block parameter: what every jump passes
        if let Some(bi) = f.blocks.iter().position(|b| b.params.contains(&v)) {
            let j = f.blocks[bi].params.iter().position(|&p| p == v).unwrap();
            let mut ins = Vec::new();
            for b in &f.blocks {
                match &b.term {
                    mir::Term::Jump(t, xs) if *t as usize == bi => ins.push(xs.get(j).copied()),
                    mir::Term::Branch(_, t, xs, e, ys) => {
                        if *t as usize == bi {
                            ins.push(xs.get(j).copied());
                        }
                        if *e as usize == bi {
                            ins.push(ys.get(j).copied());
                        }
                    }
                    _ => {}
                }
            }
            if ins.is_empty() {
                return true; // (a handler's or a resume's parameter)
            }
            return ins.into_iter().any(|x| x.is_none_or(|x| self.may_name_in(fi, x, names, seen)));
        }
        let op = f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).map(|i| i.op.clone());
        let r = match &op {
            Some(Op::Const(mir::Const::Str(s))) => names.contains(&s.as_str()),
            Some(Op::Bin(BinOp::Add, x, y)) => !(self.vals[fi as usize][*x as usize].only_num() || self.vals[fi as usize][*y as usize].only_num()),
            // a parameter of a function only called directly, with constants there (`const_strs`)
            Some(Op::Param(_)) => match self.const_strs(fi, v) {
                Some(ks) => ks.iter().any(|k| names.contains(&k.as_str())),
                None => self.wk_symbol(fi, v).is_none(),
            },
            _ => self.wk_symbol(fi, v).is_none(),
        };
        if r && names == DEFINERS && std::env::var_os("TSN_V2_INH_DEBUG").is_some() {
            eprintln!("inh: key v{v} may name a definer: {op:?} {:?}", self.vals[fi as usize][v as usize]);
        }
        r
    }
    /// `v` of function `fi` is `Symbol.x` for a well-known x, or `Symbol.for(s)` ("for"), Symbol the intact global: x
    pub(super) fn wk_symbol(&mut self, fi: u32, v: ValId) -> Option<&'static str> {
        let (o, k) = self.def_inst(fi, v).and_then(|i| match &i.op {
            Op::GetProp(o, k) => Some((*o, k.clone())),
            // `Symbol.for(s)`: a registered symbol (Symbol.for is non-writable only by convention: it is a key of Symbol)
            Op::CallMethod(o, k, _, _) if k == "for" => Some((*o, k.clone())),
            _ => None,
        })?;
        let name = WELL_KNOWN.iter().copied().chain(["for"]).find(|w| *w == k)?;
        if name == "for" && !self.intact("for") {
            return None;
        }
        (self.global_name(fi, o)? == "Symbol" && self.global_intact("Symbol")).then_some(name)
    }
    /// A free name `n` that nothing puts on the global object: reading it throws a ReferenceError (and `typeof n` is
    /// "undefined"), so it has no value and calls nothing (`define(deps, factory)` of an AMD probe stays unknown code
    /// only when something defines `define`). Closed world (`Opts::closed`), and:
    /// - not a name the runtime installs (globals.rs, plus `eval`), a built-in module implements (nodelib.rs GLOBALS),
    ///   the global object itself or a key of Object.prototype (its prototype);
    /// - no string of the program or of lib is `n` (`prog_strs`: a computed-key definition names it somewhere, lib's
    ///   `defineGlobal(k, v)` loops included);
    /// - no write the solve sees names it or any global name (`global_intact`, `named_kept`), and the global object and
    ///   the built-in prototypes went nowhere but to property accesses (`proto_leaked`: a new prototype for the global
    ///   object).
    pub(super) fn global_absent(&mut self, n: &str) -> bool {
        if !self.opts.closed
            || crate::globals::is_global(n)
            || n == "eval"
            || crate::nodelib::GLOBALS.iter().any(|g| g.0 == n)
            || GLOBAL_OBJ.contains(&n)
            || OBJ_PROTO_KEYS.contains(&n)
            || n.starts_with("__")
            || self.prog_strs.as_ref().is_none_or(|ps| ps.contains(n))
        {
            return false;
        }
        !self.proto_leaked() && self.global_intact(n) && self.named_kept(n) && self.global_intact("globalThis")
    }
    /// the global `n` is the built-in: no write of its name to an unknown receiver, no unknown global name defined
    pub(super) fn global_intact(&mut self, n: &str) -> bool {
        let ni = self.key(n);
        self.intact(n) && self.read(NK::Inh(INH_GLOBAL)).is_empty() && self.read(NK::Inh(ni | INH_GOBJ_BIT)).is_empty()
    }
    /// `Object.defineProperty(t, k, d)` on an unknown t with the key `kv`: when the key is known (a constant string that
    /// no number converts to, or a well-known symbol), flows that key (also as maybe an accessor / read-only) and says so;
    /// `set`: `Reflect.set(t, k, v)`, a [[Set]] of a known key (also number keys)
    pub(super) fn define_known(&mut self, fi: u32, set: bool, target: ValId, kv: ValId) -> bool {
        if self.proto_free() {
            // (closed world: the target is no built-in prototype, not the global object; maybe a built-in global object
            // when it is an unknown value)
            if !self.vals[fi as usize][target as usize].top {
                (self.cur_g, self.cur_gobjs) = (false, Vec::new());
                return true;
            }
            let k = match self.const_strs(fi, kv) {
                Some(ks) if ks.len() == 1 => Some(ks[0].clone()),
                _ => self.wk_symbol(fi, kv).map(|w| format!("@@{w}")),
            };
            match k {
                Some(k) if !num_like(&k) => {
                    let (g, objs) = (self.cur_g, self.cur_gobjs.clone());
                    self.gval_write(Some(&k));
                    if k == "__proto__" {
                        (self.cur_g, self.cur_gobjs) = (g, objs);
                        self.gval_write(None);
                    }
                }
                _ => self.gval_write(None),
            }
            return true;
        }
        // (closed world: a key defined on the global object itself is a global name, no accessor of Object.prototype; a
        // getter defined there that writes through `this` when read as `globalThis.k` is not followed)
        let glob = self.opts.closed && self.global_name(fi, target).is_some_and(|n| GLOBAL_OBJ.contains(&n));
        if set {
            // `Reflect.set(t, k, v)` (or any `x.set(t, k)`: a Map's, a typed array's): a [[Set]], no accessor is made
            return match self.key_class(fi, kv) {
                Some(s) if s.is_empty() => {
                    self.flow(NK::Inh(INH_NUM), &AV::top());
                    true
                }
                Some(s) => {
                    self.write_unknown(Some(&s));
                    true
                }
                None => match self.const_str(fi, kv) {
                    Some(s) => {
                        self.write_unknown(Some(&s));
                        true
                    }
                    None => false,
                },
            };
        }
        let consts = self.const_strs(fi, kv);
        if let Some(ks) = consts.filter(|ks| ks.len() > 1) {
            if ks.iter().any(|s| num_like(s) || s == "undefined" || s == "null" || s == "__proto__") {
                return false;
            }
            for k in ks {
                let ki = self.key(&k);
                self.flow(NK::Inh(ki), &AV::top());
                self.flow(NK::Inh(ki | INH_G_BIT), &AV::top()); // (the target may be a built-in global object too)
                if !glob {
                    self.flow(NK::Inh(ki | INH_ACC_BIT), &AV::top());
                }
            }
            if !glob {
                self.flow(NK::Inh(INH_ACC), &AV::top());
            }
            return true;
        }
        let k = match self.const_strs(fi, kv).and_then(|mut v| v.pop()) {
            Some(s) if !num_like(&s) && s != "undefined" && s != "null" && s != "__proto__" => s,
            Some(_) => return false,
            None => match self.wk_symbol(fi, kv) {
                Some(w) => format!("@@{w}"),
                None => {
                    // the global object (its prototypes are not changed): any global name
                    // (the global object is no built-in global object of INH_GALL: `intact` without it)
                    let gi = self.key("globalThis");
                    let kept = [INH_ALL, gi, gi | INH_G_BIT].into_iter().all(|n| self.read(NK::Inh(n)).is_empty());
                    if self.global_name(fi, target) == Some("globalThis") && kept {
                        if self.funcs[fi as usize].locs.iter().any(|l| l.url.starts_with("tsn:/lib/")) {
                            // the runtime's own modules define only the globals they implement (lib/node/internal/globals.ts)
                            for (n, _, _) in super::super::nodelib::GLOBALS {
                                let ki = self.key(n);
                                self.flow(NK::Inh(ki), &AV::top());
                            }
                        } else {
                            self.flow(NK::Inh(INH_GLOBAL), &AV::top());
                        }
                        return true;
                    }
                    if std::env::var_os("TSN_V2_INH_DEBUG").is_some() {
                        let d = |v: ValId| self.funcs[fi as usize].blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).map(|i| format!("{:?}", i.op));
                        let kd = d(kv);
                        let sub = match self.funcs[fi as usize].blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == kv).map(|i| i.op.clone()) {
                            Some(Op::GetProp(o, _)) => d(o),
                            _ => None,
                        };
                        eprintln!("inh: defineProperty with an unknown key: {kd:?} of {sub:?}, target {:?}", d(target));
                    }
                    return false;
                }
            },
        };
        let ki = self.key(&k);
        self.flow(NK::Inh(ki), &AV::top());
        self.flow(NK::Inh(ki | INH_G_BIT), &AV::top()); // (the target may be a built-in global object too)
        if !glob {
            self.flow(NK::Inh(ki | INH_ACC_BIT), &AV::top());
            self.flow(NK::Inh(INH_ACC), &AV::top());
        }
        true
    }
}

/// keys whose value may be a built-in prototype: `F.prototype` of a built-in F, `o.__proto__` of any object
const PROTO_KEYS: &[&str] = &["prototype", "__proto__"];
/// built-ins that return a built-in prototype of the object they are given
const PROTO_GETTERS: &[&str] = &["getPrototypeOf", "getOwnPropertyDescriptor", "getOwnPropertyDescriptors", "__lookupGetter__", "__lookupSetter__"];
/// names of the global object
pub(super) const GLOBAL_OBJ: &[&str] = &["globalThis", "global", "self", "window"];
/// methods of Object / Reflect that keep no reference to their first argument (they may return it)
const ARG_SAFE: &[&str] = &["defineProperty", "defineProperties", "getOwnPropertyDescriptor", "getOwnPropertyDescriptors", "getOwnPropertyNames", "keys", "hasOwn", "has", "isFrozen", "isSealed", "isExtensible"];

/// Closed world for the built-in prototypes (`Opts::closed`). A built-in prototype (or the global object, whose own keys
/// the same facts describe) is a value only the program's own code can reach, and only through these sources:
/// `F.prototype` of an unknown F, `o.__proto__`, `o[k]` with k maybe one of those (with `Opts::ckeys`: a constant k naming
/// one; a computed key that yields one at run time stops the program, `tsn2_get_elem_cw`, rt/tsn2_closed.h),
/// `Object.getPrototypeOf(x)` and the
/// other PROTO_GETTERS, `Reflect.get(F, k)`, `super` (ClassOp::GetProto), `o[k](...)`, and the global object's names.
/// While each source's value only goes straight to a property access (a [[Get]] or [[Set]] receiver, a test), any other
/// unknown value (a parameter of an escaped function, a field of an escaped object, an unknown call's result) is not
/// one: a write to such a receiver leaves the built-in prototypes' facts alone (`proto_free`). Once one goes anywhere
/// else (an argument, a stored value, a return, a block argument), or a PROTO_GETTERS function is read as a value, or
/// the program may have defined any key there (INH_ALL), or a source's property access may run an accessor the program
/// defined there (`proto_acc_use`: the getter runs with the prototype as `this`), `INH_PROTO` holds and every unknown receiver may be one again.
impl G<'_> {
    pub(super) fn proto_leaked(&mut self) -> bool {
        !self.opts.closed || !self.read(NK::Inh(INH_PROTO)).is_empty() || !self.read(NK::Inh(INH_ALL)).is_empty()
    }
    /// a property access on source value `v` (function `fi`) may run an accessor the program defined on a built-in
    /// prototype (with the prototype as `this`): a key defined there (`ki | INH_ACC_BIT`), or a computed key once any was
    fn proto_acc_use(&mut self, fi: u32, v: ValId) -> bool {
        if self.read(NK::Inh(INH_ACC)).is_empty() {
            return false;
        }
        let uses: Vec<Result<String, ()>> = self.funcs[fi as usize]
            .blocks
            .iter()
            .flat_map(|b| b.insts.iter())
            .filter_map(|i| match &i.op {
                Op::GetProp(o, k) | Op::SetProp(o, k, _) | Op::LoadMethod(o, k) if *o == v => Some(Ok(k.clone())),
                Op::GetElem(o, _) | Op::SetElem(o, _, _) if *o == v => Some(Err(())),
                _ => None,
            })
            .collect();
        uses.into_iter().any(|u| match u {
            Ok(k) => {
                let ki = self.key(&k);
                !self.read(NK::Inh(ki | INH_ACC_BIT)).is_empty()
            }
            Err(()) => true,
        })
    }
    fn def_op(&self, fi: u32, v: ValId) -> Option<Op> {
        self.def_inst(fi, v).map(|i| i.op.clone())
    }
    /// the instruction being evaluated (a write to an unknown receiver, an unknown call) changes no built-in prototype
    /// and no global name: none of its operands may be one (an operand that may be a built-in global object, Math, a
    /// constructor, sets `cur_g`: the caller's `gval_write` then changes that object's own keys only)
    pub(super) fn proto_free(&mut self) -> bool {
        self.cur_g = false;
        self.cur_gobjs.clear();
        if self.cur_dst == ValId::MAX || self.proto_leaked() {
            return false;
        }
        let fi = self.cur;
        let Some(op) = self.def_op(fi, self.cur_dst) else { return false };
        // (a callee is no built-in prototype: none is a constructor, `val_escapes`)
        let xs: Vec<ValId> = match &op {
            Op::Construct(f, args, nt, _) => args.iter().copied().chain([*nt].into_iter().filter(|nt| nt != f)).collect(),
            Op::Call(_, t, args) => [*t].into_iter().chain(args.iter().copied()).collect(),
            op => operands(op),
        };
        // (a runtime native other than the definer changes no own key of a built-in global object it is given:
        // `__tsn2_ta_new(new.target, …)`)
        let native = matches!(&op, Op::Native(n, _) if !n.contains("define"));
        // `G.k(...)` on a built-in global object whose own `k` no write may have changed is that built-in method: it
        // defines nothing on its receiver (`Object.defineProperty(t, …)` writes `t`; `__defineGetter__` writes `this`)
        let builtin_recv = match &op {
            Op::CallMethod(o, k, _, _) if !k.starts_with("__define") => {
                let ki = self.key(k);
                // (a write to an unknown receiver that may be one flows `ki | INH_G_BIT` too: `write_unknown`)
                let kept = [ki | INH_G_BIT, INH_GALL, INH_ALL].into_iter().all(|n| self.read(NK::Inh(n)).is_empty());
                kept.then_some(*o)
            }
            _ => None,
        };
        for x in xs {
            if self.proto_src(fi, x) {
                return false;
            }
            if !native && Some(x) != builtin_recv && self.gobj_src(fi, x) {
                if std::env::var_os("TSN_V2_INH_DEBUG").is_some() {
                    eprintln!("inh: g operand v{x} {:?} of {op:?}", self.def_op(fi, x));
                }
                // (a global read by name: that object's own keys only, `INH_GOBJ_BIT`)
                match self.def_op(fi, x) {
                    Some(Op::Global(n)) => {
                        let ni = self.key(&n);
                        self.cur_gobjs.push(ni);
                    }
                    _ => self.cur_g = true,
                }
            }
        }
        true
    }
    /// (closed world) the unknown call being evaluated calls a built-in global function or a method of a built-in global
    /// object read by name that no write may have replaced: no definer leaked to an unknown value is its callee (a
    /// definer by name is `unknown_call`'s `named`)
    pub(super) fn callee_builtin(&mut self) -> bool {
        if self.cur_dst == ValId::MAX {
            return false;
        }
        let fi = self.cur;
        let glob = |g: &mut Self, f: ValId| match g.def_op(fi, f) {
            Some(Op::Global(n)) if !GLOBAL_OBJ.contains(&n.as_str()) && g.global_intact(&n) => Some(n),
            _ => None,
        };
        match self.def_op(fi, self.cur_dst) {
            Some(Op::Construct(f, ..) | Op::Call(f, ..)) => glob(self, f).is_some(),
            Some(Op::CallMethod(o, k, ..)) if !k.starts_with("__define") => {
                glob(self, o).is_some() && {
                    let ki = self.key(&k);
                    [ki | INH_G_BIT, INH_GALL, INH_ALL].into_iter().all(|n| self.read(NK::Inh(n)).is_empty())
                }
            }
            _ => false,
        }
    }
    /// (closed world) `o.k` read as a value (function `fi`) may be a defining built-in: `__defineGetter__` of any object,
    /// the others only of Object / Reflect (a copy elsewhere was read as a value from them first, or through a computed
    /// key: that read leaked it)
    pub(super) fn may_hold_definer(&mut self, fi: u32, o: ValId, k: &str) -> bool {
        if k.starts_with("__define") {
            return true;
        }
        let object = matches!(self.def_op(fi, o), Some(Op::Global(n) | Op::GetProp(_, n)) if n == "Object") || !self.read(NK::Inh(INH_OBJVAL)).is_empty();
        object || self.may_be_reflect_cw(fi, o)
    }
    /// the key a defining built-in called by name defines (`o.defineProperty(t, "k", d)`, `o.__defineGetter__("k", f)`),
    /// when it is one constant (not a number's text, not `__proto__`) or a well-known symbol
    pub(super) fn definer_key(&mut self) -> Option<String> {
        let fi = self.cur;
        let (m, args) = match self.def_op(fi, self.cur_dst)? {
            Op::CallMethod(_, m, args, _) => (m, args),
            _ => return None,
        };
        let kv = match m.as_str() {
            "defineProperty" | "set" => *args.get(1)?,
            "__defineGetter__" | "__defineSetter__" => *args.first()?,
            _ => return None,
        };
        let k = match self.const_strs(fi, kv) {
            Some(ks) if ks.len() == 1 => ks[0].clone(),
            _ => format!("@@{}", self.wk_symbol(fi, kv)?),
        };
        (!num_like(&k) && k != "__proto__").then_some(k)
    }
    /// the function being evaluated is one of the runtime's own modules (lib/)
    pub(super) fn in_lib(&self) -> bool {
        self.funcs[self.cur as usize].locs.iter().any(|l| l.url.starts_with("tsn:/lib/"))
    }
    /// (opt ckeys) `o[k]` with this key (function `fi`) is checked at run time: it never yields a built-in prototype, the
    /// global object or a defining / prototype-reading built-in (rt/tsn2_closed.h); a constant key is followed here
    pub(super) fn cw_key(&mut self, fi: u32, k: ValId) -> bool {
        self.opts.ckeys && self.const_str(fi, k).is_none() // (every GetElemV / CallMethodElem is checked: emit_c.rs)
    }
    /// value `x` of function `fi` may be a built-in global object other than the global object (Math, Object, a
    /// constructor): straight from a global read, `globalThis.k` / `globalThis[k]`, `o.constructor`. Their own keys are
    /// facts too (`intact`: Math.floor, Symbol.for): a write to one is a write to an unknown receiver as before
    fn gobj_src(&mut self, fi: u32, x: ValId) -> bool {
        if !self.vals[fi as usize][x as usize].top {
            return false;
        }
        match self.def_op(fi, x) {
            Some(Op::Global(_)) => true,
            Some(Op::GetProp(_, k)) if k == "constructor" => true,
            Some(Op::GetProp(o, _) | Op::GetElem(o, _)) => matches!(self.def_op(fi, o), Some(Op::Global(n)) if GLOBAL_OBJ.contains(&n.as_str())),
            None => self.param_args(fi, x).is_some_and(|xs| {
                self.proto_depth += 1;
                let r = self.proto_depth <= 8 && xs.into_iter().any(|a| a != x && self.gobj_src(fi, a));
                self.proto_depth -= 1;
                r
            }),
            _ => false,
        }
    }
    /// a built-in global object went into an unknown value (`INH_GVAL`): a write to an unknown receiver may change its own
    /// keys, the facts `intact` reads (`NK::Inh(ki | INH_G_BIT)`, `INH_GALL`), not those of the prototypes
    /// (`cur_g`: an operand may be a built-in global object itself, its own keys may change whatever INH_GVAL says)
    pub(super) fn gval_write(&mut self, k: Option<&str>) {
        let objs = std::mem::take(&mut self.cur_gobjs);
        let cur_g = std::mem::take(&mut self.cur_g);
        let rt = std::mem::take(&mut self.cur_gw_rt);
        let any = cur_g || !self.read(NK::Inh(INH_GVAL)).is_empty();
        if !any && objs.is_empty() || k == Some("") {
            return; // ("": number keys)
        }
        match k {
            Some(k) => {
                let ki = self.key(k);
                self.flow(NK::Inh(ki | INH_G_BIT), &AV::top());
            }
            // (opt ckeys: a computed-key write or a defining built-in that reaches a built-in global object stops the
            // program, rt/tsn2_closed.h `tsn2_cw_gwrite`: only those read by name are followed)
            // (the runtime's own modules, lib/, define computed keys on their own objects only, as `define_known`
            // assumes for the globals they implement)
            None if any && !(self.opts.ckeys && rt) && !(self.opts.closed && !cur_g && self.in_lib()) => self.flow(NK::Inh(INH_GALL), &AV::top()),
            None => {
                for ni in objs {
                    self.flow(NK::Inh(ni | INH_GOBJ_BIT), &AV::top());
                }
            }
        }
    }
    /// value `x` of function `fi` may be a built-in prototype or the global object, straight from a source
    fn proto_src(&mut self, fi: u32, x: ValId) -> bool {
        let top = |g: &G, v: ValId| g.vals[fi as usize][v as usize].top;
        if !top(self, x) {
            return false;
        }
        match self.def_op(fi, x) {
            Some(Op::Global(n)) => GLOBAL_OBJ.contains(&n.as_str()),
            Some(Op::GetProp(o, k)) => k == "__proto__" || (k == "prototype" || GLOBAL_OBJ.contains(&k.as_str())) && top(self, o),
            // a computed key (`Opts::ckeys`): only a constant names one; any other key that yields a built-in prototype or the
            // global object stops the program (`tsn2_get_elem_cw`, rt/tsn2_closed.h: the assumption is checked, not trusted)
            Some(Op::GetElem(_, k)) if self.opts.ckeys => self.const_str(fi, k).is_some_and(|s| PROTO_KEYS.contains(&s.as_str()) || GLOBAL_OBJ.contains(&s.as_str())),
            // (without: any key that may be one of those names, `o["__proto__"]` being Object.prototype for a plain o)
            Some(Op::GetElem(o, k)) => (self.may_name(fi, k, PROTO_KEYS) || self.may_name(fi, k, GLOBAL_OBJ)) && !self.own_guarded(fi, x, o, k),
            Some(Op::CallMethod(o, k, args, _)) => {
                top(self, o)
                    && (PROTO_GETTERS.contains(&k.as_str())
                        || k == "get" && args.len() >= 2 && self.may_name(fi, args[1], PROTO_KEYS) && self.may_be_reflect_cw(fi, o))
            }
            Some(Op::CallMethodElem(o, k, ..)) => self.may_hold_getters(fi, o) && self.may_name(fi, k, PROTO_GETTERS),
            Some(Op::Class(mir::ClassOp::GetProto, _)) => true,
            // a block parameter: any argument a source (`val_escapes` followed the arguments into it)
            None => self.param_args(fi, x).is_some_and(|xs| xs.into_iter().any(|a| a != x && self.proto_src_depth(fi, a))),
            // a module variable a source was stored in (`val_escapes` followed its reads)
            Some(Op::LoadModVar(d)) => {
                let stores: Vec<(u32, ValId)> = self.inh_idx.get_or_init(|| InhIndex::build(self.funcs)).mod_stores.get(&d).cloned().unwrap_or_default();
                stores.into_iter().any(|(gi, y)| !matches!(self.def_inst(gi, y).map(|i| &i.op), Some(Op::LoadModVar(_))) && self.proto_src(gi, y))
            }
            _ => false,
        }
    }
    /// `v = o[k]` (function `fi`) only runs where `o` has an own property `k` (`Object.prototype.hasOwnProperty.call(o, k)`,
    /// `Object.hasOwn(o, k)`, the global Object's) decided the branch into its block): an own property is no inherited
    /// prototype (and holds a built-in prototype only if one was stored, INH_PROTO)
    fn own_guarded(&self, fi: u32, v: ValId, o: ValId, k: ValId) -> bool {
        let f = &self.funcs[fi as usize];
        let Some(bi) = f.blocks.iter().position(|b| b.insts.iter().any(|i| i.dst == v)) else { return false };
        let mut preds = f.blocks.iter().filter(|b| mir::edges(b).iter().any(|(t, _)| *t as usize == bi));
        let (Some(p), None) = (preds.next(), preds.next()) else { return false };
        let mir::Term::Branch(c, t, _, e, _) = &p.term else { return false };
        if *t as usize != bi || *e as usize == bi {
            return false;
        }
        let def = |x: ValId| self.def_inst(fi, x).map(|i| &i.op);
        let c = match def(*c) {
            Some(Op::Truthy(x)) => *x,
            _ => *c,
        };
        match def(c) {
            Some(Op::CallMethod(m, n, args, _)) if n == "call" && args.len() >= 2 && args[0] == o && args[1] == k => {
                let Some(Op::GetProp(p, h)) = def(*m) else { return false };
                let Some(Op::GetProp(g, pr)) = def(*p) else { return false };
                h == "hasOwnProperty" && pr == "prototype" && matches!(def(*g), Some(Op::Global(n)) if n == "Object")
            }
            Some(Op::CallMethod(g, n, args, _)) if n == "hasOwn" && args.len() >= 2 && args[0] == o && args[1] == k => {
                matches!(def(*g), Some(Op::Global(n)) if n == "Object")
            }
            _ => false,
        }
    }
    /// the values the jumps pass to block parameter `p` of function `fi` (None: not a block parameter)
    fn param_args(&self, fi: u32, p: ValId) -> Option<Vec<ValId>> {
        let f = &self.funcs[fi as usize];
        let bi = f.blocks.iter().position(|b| b.params.contains(&p))?;
        let j = f.blocks[bi].params.iter().position(|&q| q == p)?;
        Some(f.blocks.iter().flat_map(|b| mir::edges(b)).filter(|(t, _)| *t as usize == bi).filter_map(|(_, args)| args.get(j).copied()).collect())
    }
    /// `proto_src` through at most 8 block parameters (a loop of them: not a source)
    fn proto_src_depth(&mut self, fi: u32, x: ValId) -> bool {
        self.proto_depth += 1;
        let r = self.proto_depth <= 8 && self.proto_src(fi, x);
        self.proto_depth -= 1;
        r
    }
    /// `o` (function `fi`) may be Reflect (`Reflect.get(F, "prototype")`): with ckeys a computed read finds it by name
    /// only on the global object, itself a source (a leak of it is INH_PROTO), so not through INH_LEAK
    fn may_be_reflect_cw(&mut self, fi: u32, o: ValId) -> bool {
        if !self.opts.ckeys {
            return self.may_be_reflect(fi, o);
        }
        self.global_name(fi, o) == Some("Reflect") || !self.read(NK::Inh(INH_REFLECT)).is_empty() || matches!(self.def_op(fi, o), Some(Op::GetProp(_, k)) if k == "Reflect")
    }
    /// value `v` of function `fi` is used anywhere but as a property access's receiver, a test, or the first argument of
    /// an ARG_SAFE method of the global Object / Reflect whose result is not used
    fn proto_escapes(&mut self, fi: u32, v: ValId) -> bool {
        self.val_escapes(fi, v, false)
    }
    /// as `proto_escapes`; `calls`: also as the receiver of a method call (the global Object: `Object.keys(x)`)
    pub(super) fn val_escapes(&mut self, fi: u32, v: ValId, calls: bool) -> bool {
        if let Some(&r) = self.proto_uses.get(&(fi, v)) {
            return r;
        }
        self.proto_uses.insert((fi, v), true); // (a cycle through a module variable: conservative)
        let f = &self.funcs[fi as usize];
        let unused = |d: ValId| f.blocks.iter().flat_map(|b| b.insts.iter()).all(|i| !operands(&i.op).contains(&d)) && f.blocks.iter().all(|b| !term_uses(&b.term, d));
        let nullish = |x: ValId| x != v && f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| i.dst == x && matches!(&i.op, Op::Const(mir::Const::Null | mir::Const::Undef)));
        let objref = |o: ValId| o != v && f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| i.dst == o && matches!(&i.op, Op::Global(n) if n == "Object" || n == "Reflect"));
        // a built-in of the global Object / Reflect that keeps no reference to `v` other than as a [[Prototype]]
        // (`Object.create(v)`, `Object.setPrototypeOf(o, v)`: reached again only through PROTO_GETTERS / `__proto__`)
        let safe_call = |o: ValId, k: &str, args: &[ValId], d: ValId| {
            objref(o)
                && match k {
                    _ if ARG_SAFE.contains(&k) => args.first() == Some(&v) && !args[1..].contains(&v) && unused(d),
                    "getPrototypeOf" | "create" | "keys" | "getOwnPropertyNames" | "isPrototypeOf" => args.first() == Some(&v) && !args[1..].contains(&v),
                    "setPrototypeOf" => args.get(1) == Some(&v) && args[0] != v && !args[2..].contains(&v),
                    _ => false,
                }
        };
        let mut mods = Vec::new();
        let bad = f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| match &i.op {
            Op::GetProp(..) | Op::LoadMethod(..) | Op::Truthy(_) | Op::TypeChk(..) | Op::IsNullish(_) | Op::Unary(UnOp::Typeof | UnOp::Not, _) => false,
            Op::Bin(BinOp::StrictEq | BinOp::StrictNe, ..) => false,
            // (`class C extends v`: C's [[Prototype]], reached again only through `super` / ClassOp::GetProto, a source)
            Op::Class(mir::ClassOp::MakeClass { derived: true }, xs) if xs.get(1) == Some(&v) && xs[0] != v && !xs[2..].contains(&v) => false,
            // (`v == null`: no conversion of `v`)
            Op::Bin(BinOp::LooseEq | BinOp::LooseNe, a, b) if nullish(if *a == v { *b } else { *a }) => false,
            // (`x instanceof v`, `k in v`: reads of `v`'s keys, `v.prototype`, `v[@@hasInstance]`)
            Op::Bin(BinOp::InstanceOf | BinOp::In, x, c) if *c == v && *x != v => false,
            Op::CallMethod(o, _, args, _) if calls && *o == v && !args.contains(&v) => false,
            Op::CallMethodElem(o, k, args, _) if calls && *o == v && *k != v && !args.contains(&v) => false,
            // a callee (`super(...)`'s parent constructor; no built-in prototype is a constructor, Function.prototype
            // called returns undefined)
            Op::Construct(c, args, _, _) if *c == v && !args.contains(&v) => false, // (new.target: `v` itself or another value)
            Op::Call(c, t, args) if *c == v && *t != v && !args.contains(&v) => false,
            Op::SetProp(_, _, x) => *x == v,
            Op::GetElem(_, k) => *k == v,
            Op::SetElem(_, k, x) => *k == v || *x == v,
            Op::CallMethod(o, k, args, _) if args.contains(&v) => !safe_call(*o, k, args, i.dst),
            // a module variable (`const P = Object.getPrototypeOf(...)`): what every read of it does
            Op::StoreModVar(d, x) if *x == v => {
                mods.push(*d);
                false
            }
            op => operands(op).contains(&v),
        }) || f.blocks.iter().any(|b| match &b.term {
            mir::Term::Branch(..) | mir::Term::Jump(..) => false, // (a test; block arguments below)
            t => term_uses(t, v),
        });
        // a block argument (`x?.y`, `a ?? b`): what the block parameter does
        let mut params: Vec<ValId> = Vec::new();
        for b in &f.blocks {
            for (t, args) in mir::edges(b) {
                for (j, a) in args.iter().enumerate() {
                    if *a == v {
                        match f.blocks[t as usize].params.get(j) {
                            Some(&p) => params.push(p),
                            None => params.push(ValId::MAX),
                        }
                    }
                }
            }
        }
        let loads: Vec<(u32, ValId)> = if bad || mods.is_empty() {
            Vec::new()
        } else {
            let idx = self.inh_idx.get_or_init(|| InhIndex::build(self.funcs));
            mods.iter().flat_map(|d| idx.mod_loads.get(d).into_iter().flat_map(|v| v.iter().copied())).collect()
        };
        let bad = bad || params.contains(&ValId::MAX) || loads.into_iter().any(|(gi, l)| self.val_escapes(gi, l, calls)) || params.into_iter().any(|p| self.val_escapes(fi, p, calls));
        self.proto_uses.insert((fi, v), bad);
        bad
    }
    /// `o` (function `fi`) may be the global Object or Reflect (whose functions PROTO_GETTERS are)
    fn may_hold_getters(&mut self, fi: u32, o: ValId) -> bool {
        matches!(self.global_name(fi, o), Some("Object" | "Reflect")) || !self.read(NK::Inh(INH_REFLECT)).is_empty() || !self.read(NK::Inh(INH_OBJVAL)).is_empty()
    }
    /// the global Object read here (value `v` of function `fi`) goes elsewhere than to a property access or method call
    pub(super) fn object_escapes(&mut self, fi: u32, v: ValId) -> bool {
        self.opts.closed && self.val_escapes(fi, v, true)
    }
    /// after instruction `i` of function `fi` got a Top value: a source whose value goes elsewhere, or a PROTO_GETTERS
    /// function read as a value, makes INH_PROTO hold
    pub(super) fn proto_check(&mut self, fi: u32, i: &mir::Inst) {
        if !self.opts.closed || self.opts.seal || self.dry.is_some() {
            return;
        }
        // a built-in global object as a value (`arr.filter(Boolean)`, `f(Math)`)
        let gleak = match &i.op {
            Op::Global(n) if !GLOBAL_OBJ.contains(&n.as_str()) => true,
            Op::GetProp(_, k) if k == "constructor" => true,
            Op::GetProp(o, _) | Op::GetElem(o, _) => matches!(self.def_op(fi, *o), Some(Op::Global(n)) if GLOBAL_OBJ.contains(&n.as_str())),
            _ => false,
        } && self.read(NK::Inh(INH_GVAL)).is_empty()
            && self.val_escapes(fi, i.dst, true);
        if gleak {
            if std::env::var("TSN_V2_INH_DEBUG").is_ok_and(|v| v == "roots") {
                let f = &self.funcs[fi as usize];
                eprintln!("inh: global object leak by {} ({}) v{}: {:?}", f.name, f.locs.first().map(|l| l.url.as_str()).unwrap_or(""), i.dst, i.op);
            } else {
                self.flow(NK::Inh(INH_GVAL), &AV::top());
            }
        }
        let leak = match &i.op {
            Op::GetProp(o, k) if self.vals[fi as usize][*o as usize].top && PROTO_GETTERS.contains(&k.as_str()) => true,
            // (`__lookupGetter__` read by a computed name, then called by name: not followed)
            Op::GetElem(o, k) if !self.cw_key(fi, *k) && self.may_hold_getters(fi, *o) && !self.read_inert(fi, i.dst) && self.may_name(fi, *k, PROTO_GETTERS) => true,
            // a descriptor / getter of a key that may be `prototype` / `__proto__`: its value may be one
            Op::CallMethod(o, k, args, _) if self.vals[fi as usize][*o as usize].top && PROTO_GETTERS[1..].contains(&k.as_str()) => {
                let key = if k.starts_with("__lookup") { args.first() } else { args.get(1) };
                k == "getOwnPropertyDescriptors" || key.is_none_or(|&kv| self.may_name(fi, kv, PROTO_KEYS))
            }
            // (no accessor of Object.prototype is flowed for a key defined on the global object: `define_known`)
            Op::Global(n) if GLOBAL_OBJ.contains(&n.as_str()) => self.proto_escapes(fi, i.dst),
            Op::GetProp(_, k) if k == "__proto__" || k == "prototype" || GLOBAL_OBJ.contains(&k.as_str()) => (self.proto_escapes(fi, i.dst) || self.proto_acc_use(fi, i.dst)) && self.proto_src(fi, i.dst),
            Op::CallMethod(_, k, ..) if k == "get" || k == "getPrototypeOf" => (self.proto_escapes(fi, i.dst) || self.proto_acc_use(fi, i.dst)) && self.proto_src(fi, i.dst),
            Op::GetElem(..) | Op::CallMethodElem(..) | Op::Class(mir::ClassOp::GetProto, _) => (self.proto_escapes(fi, i.dst) || self.proto_acc_use(fi, i.dst)) && self.proto_src(fi, i.dst),
            _ => false,
        };
        // (TSN_V2_INH_DEBUG=roots: every leak shows, none is followed; the output is unsound)
        if leak && std::env::var("TSN_V2_INH_DEBUG").is_ok_and(|v| v == "roots") {
            let f = &self.funcs[fi as usize];
            eprintln!("inh: prototype leak by {} ({}) v{}: {:?}", f.name, f.locs.first().map(|l| l.url.as_str()).unwrap_or(""), i.dst, i.op);
            return;
        }
        if leak && self.read(NK::Inh(INH_PROTO)).is_empty() {
            self.flow(NK::Inh(INH_PROTO), &AV::top());
        }
    }
}

/// terminator `t` uses value `v`
/// `G::prog_strs`: string constants, object literal keys and the keys of `o.k = v` in every function; None when some
/// instruction may give the global object a key no string names: a computed-key write `g[k] = v` or a defining built-in
/// (`Object.defineProperty(g, k, d)`, `defineProperties(g, m)`, `g.__defineGetter__(k, f)`, ...) whose key is no constant /
/// whose map is no object literal, with g read straight from one of the global object's names (any other way the global
/// object reaches such a write is a leak of it, `proto_leaked`). (lib defines the globals it implements with keys its
/// callers spell: `defineGlobal("URL", URL)`, loops over literal pairs; its own functions are not checked)
pub(super) fn prog_strs(funcs: &[mir::Func]) -> Option<FxHashSet<String>> {
    let mut r = FxHashSet::default();
    for f in funcs {
        let lib = f.locs.iter().any(|l| l.url.starts_with("tsn:/lib/"));
        let defs: FxHashMap<ValId, &Op> = f.blocks.iter().flat_map(|b| b.insts.iter()).map(|i| (i.dst, &i.op)).collect();
        let def = |x: ValId| defs.get(&x).copied();
        let gobj = |x: ValId| match def(x) {
            Some(Op::Global(n)) | Some(Op::GetProp(_, n)) => GLOBAL_OBJ.contains(&n.as_str()),
            _ => false,
        };
        let cstr = |x: Option<&ValId>| x.is_some_and(|&x| matches!(def(x), Some(Op::Const(Const::Str(_)))));
        for i in f.blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::Const(Const::Str(k)) | Op::SetProp(_, k, _) => {
                    r.insert(k.clone());
                }
                Op::NewObj(ks, _) => r.extend(ks.iter().cloned()),
                Op::SetElem(o, k, _) if !lib && gobj(*o) && !cstr(Some(k)) => return None,
                Op::CallMethod(o, m, args, _) if !lib && DEFINERS.contains(&m.as_str()) => {
                    let own = m.starts_with("__define");
                    let target = if own { Some(o) } else { args.first() };
                    if target.is_some_and(|&t| gobj(t)) {
                        let named = match m.as_str() {
                            "defineProperties" => args.get(1).is_some_and(|&x| matches!(def(x), Some(Op::NewObj(..)))),
                            _ if own => cstr(args.first()),
                            _ => cstr(args.get(1)),
                        };
                        if !named || matches!(m.as_str(), "assign" | "setPrototypeOf") {
                            return None;
                        }
                    }
                }
                _ => {}
            }
        }
    }
    Some(r)
}

fn term_uses(t: &mir::Term, v: ValId) -> bool {
    match t {
        mir::Term::Branch(c, _, xs, _, ys) => *c == v || xs.contains(&v) || ys.contains(&v),
        mir::Term::Jump(_, xs) => xs.contains(&v),
        mir::Term::Return(x) | mir::Term::Throw(x, ..) | mir::Term::Yield { val: x, .. } | mir::Term::Await { val: x, .. } => *x == v,
        mir::Term::Unreachable => false,
    }
}

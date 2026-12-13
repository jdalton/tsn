//! Integrity changes the solve cannot follow (docs/design-v2-ir.md §3.5, "Arrays frozen out of sight").
//!
//! The in-bounds element store of a proven array (`IPred::Arr` / `ArrF64` / `ArrMaybe` on a SetElem) tests no integrity
//! level. An array the solve sees reach an integrity-changing built-in is marked `G::integ` (no such store). An escaped
//! array may also reach one through code the solve does not follow: a built-in called with an unknown target, or one
//! whose function value went somewhere as a value (`const f = Object.freeze; f(a)`). Either sets the whole-program flag
//! `G::untracked_integ`; then no escaped array site gets an unchecked element store (unescaped ones keep theirs: nothing
//! unseen reaches them).
//!
//! The built-ins (`INTEG_FNS`): Object.freeze / seal / preventExtensions, Object.defineProperty / defineProperties
//! (an index or `length` made read-only or non-configurable), Reflect.defineProperty / preventExtensions, and
//! `__defineGetter__` / `__defineSetter__` (an index made an accessor). The flag is set by:
//!   (a) a call of one of them by name (`Object.freeze(x)`, `o.freeze(x)` on any unknown `o`, a method of an escaped
//!       object so named) whose target is unknown (Top), unless the call cannot touch an array element: the target is
//!       the global object or `G.prototype` of a built-in global G other than Array; the key is a constant naming no
//!       index and not `length`, or a symbol (`Symbol.x`, `Symbol.for(s)`); `defineProperty`'s descriptor is a literal
//!       `{ value?, writable: true, enumerable?, configurable: true }`; `defineProperties`' map a known literal without
//!       such keys;
//!   (b) one of them read as a value: `o.freeze` on an unknown `o` whose value is used other than tested or converted
//!       (`typeof`, truthiness, `===`, `String(v)`), `o[k]` / `o[k](...)` on an unknown `o` where k may be one of the names, `Reflect.get(t, k)` /
//!       `Object.getOwnPropertyDescriptor(t, k)` of an unknown t where k may be one, `getOwnPropertyDescriptors(t)`, or
//!       the global Object / Reflect itself going anywhere as a value.
//! The flag only grows with the facts (every condition is monotone), so it is the same for every worklist order; the
//! place reported is the least (function, instruction) that set it.
use super::*;

/// the built-ins that may change an array's element or length attributes (by method name)
pub(super) const INTEG_FNS: &[&str] = &["freeze", "seal", "preventExtensions", "defineProperty", "defineProperties", "__defineGetter__", "__defineSetter__"];

/// the source place of instruction `v` of function `fi`
fn place(g: &G, fi: u32, v: ValId) -> String {
    let f = &g.funcs[fi as usize];
    let src = f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).map_or(u32::MAX, |i| i.src);
    let n = if f.name.is_empty() { "<anonymous>" } else { f.name.as_str() };
    match f.locs.iter().find(|l| l.off == src && src != u32::MAX).or(f.locs.first()) {
        Some(l) => format!("{}:{}:{} (in {n})", l.url, l.line, l.col),
        None => format!("(in {n})"),
    }
}

impl G<'_> {
    /// code the solve does not follow may change the integrity of escaped arrays (`what`: how), at the instruction being
    /// evaluated
    fn integ_untracked(&mut self, what: &'static str) {
        if self.dry.is_some() {
            return;
        }
        let at = (self.cur, self.cur_dst);
        if self.untracked_integ.is_none_or(|(f, v, _)| at < (f, v)) {
            self.untracked_integ = Some((at.0, at.1, what));
        }
    }
    /// the instruction being evaluated
    fn integ_op(&self) -> Option<Op> {
        if self.cur_dst == ValId::MAX {
            return None;
        }
        self.funcs[self.cur as usize].blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == self.cur_dst).map(|i| i.op.clone())
    }
    /// value `v` of the function being evaluated is a key that names no array index and not `length` (a constant string,
    /// or one of the constants every direct caller passes)
    fn integ_key_harmless(&mut self, v: ValId) -> bool {
        let fi = self.cur;
        let a = &self.vals[fi as usize][v as usize];
        if !a.top && a.objs.is_empty() && a.prim & P_STR == 0 {
            return true; // (a symbol)
        }
        if self.wk_symbol(fi, v).is_some() {
            return true;
        }
        // `Symbol.x` of a well-known x, `Symbol.for(s)`, `Symbol(s)`: Symbol the built-in binding (pinned; its own keys are
        // non-writable or never written: global_fixed)
        let wk = match self.funcs[fi as usize].blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).map(|i| &i.op) {
            Some(Op::GetProp(o, k)) if inh::WELL_KNOWN.contains(&k.as_str()) => self.global_name(fi, *o) == Some("Symbol"),
            // `Symbol.for(s)`, `Symbol(s)`: a symbol
            Some(Op::CallMethod(o, k, ..)) if k == "for" => self.global_name(fi, *o) == Some("Symbol"),
            Some(Op::Call(f, ..)) => self.global_name(fi, *f) == Some("Symbol"),
            _ => false,
        };
        if wk && self.global_fixed("Symbol") {
            return true;
        }
        self.const_strs(fi, v).is_some_and(|ks| ks.iter().all(|k| !inh::num_like(k) && k != "length"))
    }
    /// value `t` of the function being evaluated is no array: the global object, or `G.prototype` of a built-in global G
    /// other than Array (Array.prototype is an array)
    fn integ_not_array(&mut self, t: ValId) -> bool {
        let fi = self.cur;
        if inh::GLOBAL_OBJ.contains(&self.global_name(fi, t).unwrap_or("")) {
            return true;
        }
        let f = &self.funcs[fi as usize];
        let g = match f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == t).map(|i| &i.op) {
            Some(Op::GetProp(o, k)) if k == "prototype" => self.global_name(fi, *o).map(str::to_string),
            _ => None,
        };
        g.is_some_and(|n| n != "Array" && n.starts_with(|c: char| c.is_ascii_uppercase()) && self.global_fixed(&n))
    }
    /// value `d` of the function being evaluated is an object literal `{ value?, writable: true, enumerable?, configurable:
    /// true }`: as a descriptor it leaves an element a plain data property
    fn integ_plain_desc(&self, d: ValId) -> bool {
        let f = &self.funcs[self.cur as usize];
        let Some(Op::NewObj(keys, vals)) = f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == d).map(|i| &i.op) else { return false };
        let is_true = |v: ValId| f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| i.dst == v && matches!(i.op, Op::Const(Const::Bool(true))));
        let at = |k: &str| keys.iter().position(|x| x == k);
        keys.iter().all(|k| matches!(k.as_str(), "value" | "writable" | "enumerable" | "configurable"))
            && at("writable").is_some_and(|j| is_true(vals[j]))
            && at("configurable").is_some_and(|j| is_true(vals[j]))
    }
    /// a call by method name `k` of code the solve does not see (`unknown_call`): an integrity-changing built-in reaching
    /// array sites marks them `integ`; one reaching an unknown target sets the flag, rule (a)
    pub(super) fn integ_unknown_call(&mut self, this: &AV, args: &[AV], k: Option<&str>) {
        let Some(k) = k.filter(|k| INTEG_FNS.contains(k)) else { return };
        let own = k.starts_with("__define");
        let Some(t) = (if own { Some(this) } else { args.first() }) else { return };
        for &s in &t.objs {
            if matches!(self.sites[s as usize], SiteKind::Arr) {
                self.integ.insert(s); // (it escapes too)
            }
        }
        if !t.top {
            return;
        }
        let call_args = match self.integ_op() {
            Some(Op::CallMethod(_, m, xs, _)) if m == k => Some(xs),
            _ => None,
        };
        // (the global object is no array; a descriptor that keeps an element a plain writable, configurable data property
        // changes no integrity)
        let global_target = call_args.as_ref().and_then(|xs| xs.first().copied()).is_some_and(|t| self.integ_not_array(t));
        let harmless = global_target
            || match (k, call_args) {
            ("defineProperty", Some(xs)) if xs.len() >= 3 && self.integ_plain_desc(xs[2]) => true,
            ("defineProperty", Some(xs)) if xs.len() >= 2 => self.integ_key_harmless(xs[1]),
            ("__defineGetter__" | "__defineSetter__", Some(xs)) if !xs.is_empty() => self.integ_key_harmless(xs[0]),
            ("defineProperties", Some(xs)) if xs.len() >= 2 => {
                let p = self.vals[self.cur as usize][xs[1] as usize].clone();
                !p.top
                    && !p.objs.is_empty()
                    && p.objs.iter().all(|&s| !self.esc[s as usize] && !self.unsealed[s as usize] && matches!(&self.sites[s as usize], SiteKind::Obj(_, ks) if ks.iter().all(|k| !inh::num_like(k) && k != "length")))
            }
            _ => false,
        };
        if !harmless {
            self.integ_untracked(match k {
                "freeze" | "seal" | "preventExtensions" => "an integrity level given to an unknown value",
                _ => "a property defined on an unknown value",
            });
        }
    }
    /// `Object.freeze(x)` (and seal / preventExtensions) modeled (`integrity_call`) with an unknown x
    pub(super) fn integ_level_unknown(&mut self) {
        self.integ_untracked("an integrity level given to an unknown value");
    }
    /// value `v` of function `fi` is only tested, compared or converted (`typeof`, truthiness, `===`, `String(v)`): a
    /// built-in function read into it is neither called nor passed on (converting it runs Function.prototype.toString,
    /// a sealed built-in, not the function)
    fn integ_inert(&self, fi: u32, v: ValId) -> bool {
        let f = &self.funcs[fi as usize];
        let conv = |x: ValId| f.blocks.iter().flat_map(|b| b.insts.iter()).any(|i| i.dst == x && matches!(&i.op, Op::Global(n) if matches!(n.as_str(), "String" | "Number" | "Boolean")));
        f.blocks.iter().flat_map(|b| b.insts.iter()).all(|i| match &i.op {
            Op::Unary(..) | Op::Bin(..) | Op::Truthy(_) | Op::ToNum(_) | Op::ToStr(_) | Op::IsNullish(_) => true,
            Op::Call(c, t, xs) => *c != v && *t != v && (!xs.contains(&v) || conv(*c)),
            op => !operands(op).contains(&v),
        }) && f.blocks.iter().all(|b| match &b.term {
            mir::Term::Branch(_, _, xs, _, ys) => !xs.contains(&v) && !ys.contains(&v),
            mir::Term::Jump(_, xs) => !xs.contains(&v),
            mir::Term::Return(x) | mir::Term::Throw(x, ..) | mir::Term::Yield { val: x, .. } | mir::Term::Await { val: x, .. } => *x != v,
            mir::Term::Unreachable => true,
        })
    }
    /// after the transfer of instruction `i` of function `fi` (rule (b)): one of the built-ins read as a value
    pub(super) fn integ_value_read(&mut self, fi: u32, i: &mir::Inst) {
        if self.untracked_integ.is_some_and(|(f, v, _)| (f, v) <= (fi, i.dst)) {
            return; // (set at a place before this one already)
        }
        let top = |g: &G, x: ValId| g.vals[fi as usize][x as usize].top;
        let leak = match &i.op {
            Op::GetProp(o, k) => INTEG_FNS.contains(&k.as_str()) && (top(self, *o) || k.starts_with("__define")) && !self.integ_inert(fi, i.dst),
            Op::GetElem(o, k) => top(self, *o) && !self.integ_inert(fi, i.dst) && self.may_name(fi, *k, INTEG_FNS),
            Op::CallMethodElem(o, k, ..) => top(self, *o) && self.may_name(fi, *k, INTEG_FNS),
            Op::CallMethod(o, m, xs, _) if top(self, *o) && xs.first().is_some_and(|&t| top(self, t)) => match m.as_str() {
                "get" | "getOwnPropertyDescriptor" => xs.len() >= 2 && self.may_name(fi, xs[1], INTEG_FNS),
                "getOwnPropertyDescriptors" => true,
                _ => false,
            },
            Op::Global(n) if n == "Object" || n == "Reflect" => self.val_escapes(fi, i.dst, true),
            _ => false,
        };
        if leak {
            self.integ_untracked("an integrity-changing built-in read as a value");
        }
    }
}

/// the flag and its place, for TSN_V2_COLLECT and TSN_V2_STATS=guards
pub(super) fn report(g: &G) -> String {
    match g.untracked_integ {
        Some((fi, v, what)) => format!("untracked integrity: set at {} ({what}): escaped arrays get no unchecked element store\n", place(g, fi, v)),
        None => "untracked integrity: not set\n".to_string(),
    }
}

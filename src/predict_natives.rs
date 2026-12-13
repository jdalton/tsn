//! Summaries of standard built-ins the solve models (model (3)): one table of what a built-in returns
//! and does with its arguments, used only while the built-in is intact (`NK::Inh`: no write of the member's key or of
//! the global's name to an unknown receiver — `Math.max = …`, `globalThis.Math = …` —, no defining built-in reached an
//! unknown value). Anything not in the table stays "arguments escape, result Top". Standard built-ins only.
use super::*;

/// Math's functions: every one returns a number and calls no user code when its arguments are primitives (ToNumber of a
/// primitive runs none); none retains an argument.
const MATH_FNS: &[&str] = &[
    "abs", "acos", "acosh", "asin", "asinh", "atan", "atan2", "atanh", "cbrt", "ceil", "clz32", "cos", "cosh", "exp", "expm1", "floor", "fround",
    "hypot", "imul", "log", "log10", "log1p", "log2", "max", "min", "pow", "random", "round", "sign", "sin", "sinh", "sqrt", "tan", "tanh", "trunc",
];
/// Math functions LIR calls directly (IPred::MathFn): the runtime's native is exactly the C function of ToNumber of the
/// argument (rt/tsn2_lib.h TSN2_MATH1: fabs / sqrt, correctly rounded IEEE operations; floor / ceil / trunc / round:
/// tsn2p_floor ..., the natives' functions inline; sign / fround: C expressions)
/// The rest of TSN2_MATH1 the same way: `tsn2p_math_<name>` (rt/tsn2_lib.h, defined with the native from the same
/// expression; fdlibm's NaNs made the default one).
const MATH_DIRECT: &[(&str, &str)] = &[
    ("abs", "fabs"), ("floor", "tsn2p_floor"), ("ceil", "tsn2p_ceil"), ("trunc", "tsn2p_trunc"), ("sqrt", "tsn2p_sqrt"), ("round", "tsn2p_round"),
    ("sign", "tsn2p_sign"), ("fround", "tsn2p_fround"), ("clz32", "tsn2p_clz32"), ("cbrt", "tsn2p_math_cbrt"),
    ("sin", "tsn2p_math_sin"), ("cos", "tsn2p_math_cos"), ("tan", "tsn2p_math_tan"), ("asin", "tsn2p_math_asin"),
    ("acos", "tsn2p_math_acos"), ("atan", "tsn2p_math_atan"), ("sinh", "tsn2p_math_sinh"), ("cosh", "tsn2p_math_cosh"),
    ("tanh", "tsn2p_math_tanh"), ("asinh", "tsn2p_math_asinh"), ("acosh", "tsn2p_math_acosh"), ("atanh", "tsn2p_math_atanh"),
    ("exp", "tsn2p_math_exp"), ("expm1", "tsn2p_math_expm1"), ("log", "tsn2p_math_log"), ("log2", "tsn2p_math_log2"),
    ("log10", "tsn2p_math_log10"), ("log1p", "tsn2p_math_log1p"),
];
/// The function called for a direct floor / ceil / trunc / round outside loops: the runtime's own (one call; the common
/// range without libm all the same).
pub(super) fn math_out_of_line(f: &'static str) -> &'static str {
    match f {
        "tsn2p_floor" => "tsn2_floor",
        "tsn2p_ceil" => "tsn2_ceil",
        "tsn2p_trunc" => "tsn2_trunc",
        "tsn2p_round" => "tsn2_round",
        f => f,
    }
}
/// the same with two arguments (OOp::MathFn2; rt/tsn2_opt.h: min / max with NaN and -0 < +0 as Math's, imul of ToInt32s)
const MATH_DIRECT2: &[(&str, &str)] = &[
    ("min", "tsn2p_fmin"), ("max", "tsn2p_fmax"), ("imul", "tsn2p_imul"), ("pow", "tsn2_pow"), ("atan2", "tsn2p_math_atan2"),
];
/// `Math.min` / `Math.max` of up to this many arguments are a chain of the two-argument function (ToNumber of every
/// argument first, in order; the function is associative, NaN and the zeros included)
const MATH_FOLD_MAX: usize = 8;
/// String.prototype methods LIR calls directly as the runtime's native (IPred::StrNative; rt/tsn2_lib_str.h, none
/// reads its function object): called on a proven string with primitive arguments, they run no user code (a Symbol
/// argument's TypeError is the native's own, checked after the call like any call)
/// Date.prototype methods LIR calls directly as the runtime's native behind a test that the receiver is a plain Date
/// (hidden class tsn2_date_root: Date.prototype its prototype, no own key; IPred::DateMaybe). Pinned (pins.rs).
pub const DATE_DIRECT: &[(&str, &str)] = &[
    ("getDate", "tsn2_datep_getDate"),
    ("getDay", "tsn2_datep_getDay"),
    ("getFullYear", "tsn2_datep_getFullYear"),
    ("getHours", "tsn2_datep_getHours"),
    ("getMilliseconds", "tsn2_datep_getMilliseconds"),
    ("getMinutes", "tsn2_datep_getMinutes"),
    ("getMonth", "tsn2_datep_getMonth"),
    ("getSeconds", "tsn2_datep_getSeconds"),
    ("getTime", "tsn2_datep_getTime"),
    ("getTimezoneOffset", "tsn2_datep_getTimezoneOffset"),
    ("getUTCDate", "tsn2_datep_getUTCDate"),
    ("getUTCDay", "tsn2_datep_getUTCDay"),
    ("getUTCFullYear", "tsn2_datep_getUTCFullYear"),
    ("getUTCHours", "tsn2_datep_getUTCHours"),
    ("getUTCMilliseconds", "tsn2_datep_getUTCMilliseconds"),
    ("getUTCMinutes", "tsn2_datep_getUTCMinutes"),
    ("getUTCMonth", "tsn2_datep_getUTCMonth"),
    ("getUTCSeconds", "tsn2_datep_getUTCSeconds"),
    ("setDate", "tsn2_datep_setDate"),
    ("setFullYear", "tsn2_datep_setFullYear"),
    ("setHours", "tsn2_datep_setHours"),
    ("setMilliseconds", "tsn2_datep_setMilliseconds"),
    ("setMinutes", "tsn2_datep_setMinutes"),
    ("setMonth", "tsn2_datep_setMonth"),
    ("setSeconds", "tsn2_datep_setSeconds"),
    ("setTime", "tsn2_datep_setTime"),
    ("setUTCDate", "tsn2_datep_setUTCDate"),
    ("setUTCFullYear", "tsn2_datep_setUTCFullYear"),
    ("setUTCHours", "tsn2_datep_setUTCHours"),
    ("setUTCMilliseconds", "tsn2_datep_setUTCMilliseconds"),
    ("setUTCMinutes", "tsn2_datep_setUTCMinutes"),
    ("setUTCMonth", "tsn2_datep_setUTCMonth"),
    ("setUTCSeconds", "tsn2_datep_setUTCSeconds"),
];
const STR_DIRECT: &[(&str, &str)] = &[
    ("slice", "tsn2_strp_slice"), ("substring", "tsn2_strp_substring"), ("indexOf", "tsn2_strp_indexof"), ("lastIndexOf", "tsn2_strp_lastindexof"),
    ("includes", "tsn2_strp_includes"), ("startsWith", "tsn2_strp_startswith"), ("endsWith", "tsn2_strp_endswith"), ("charAt", "tsn2_strp_charat"),
    ("toUpperCase", "tsn2_strp_toupper"), ("toLowerCase", "tsn2_strp_tolower"), ("trim", "tsn2_strp_trim"),
    // (docs/REPORT-v2static.md item 1)
    ("substr", "tsn2_strp_substr"), ("codePointAt", "tsn2_strp_codepointat"), ("at", "tsn2_strp_at"), ("concat", "tsn2_strp_concat"),
    ("trimStart", "tsn2_strp_trimstart"), ("trimEnd", "tsn2_strp_trimend"), ("repeat", "tsn2_strp_repeat"), ("padStart", "tsn2_strp_padstart"),
    ("padEnd", "tsn2_strp_padend"), ("split", "tsn2_strp_split"), ("replace", "tsn2_strp_replace"), ("replaceAll", "tsn2_strp_replaceall"),
    // (the natives the generic call runs: the argument's own Symbol.match / Symbol.search is not consulted there either)
    ("match", "tsn2_strp_match"), ("search", "tsn2_strp_search"),
    // (charCodeAt: IPred::StrCharCode, inline)
];
/// Number.prototype methods called as the natives behind the number test (IPred::StrMaybe with a tsn2_numproto_ native)
const NUM_DIRECT: &[(&str, &str)] = &[("toString", "tsn2_numproto_tostring"), ("toFixed", "tsn2_numproto_tofixed")];
/// DataView.prototype numeric read methods (rt/tsn2_bytes.h TSN2_EK_*): lowered to OOp::DvGet behind tsn2_isdv0
pub const DV_GET: &[(&str, u32)] = &[
    ("getInt8", 0), ("getUint8", 1), ("getInt16", 3), ("getUint16", 4),
    ("getInt32", 5), ("getUint32", 6), ("getFloat32", 7), ("getFloat64", 8),
];
/// Map / Set methods read inline behind a class test (rt/tsn2_collfn.h tsn2p_cm_*): (key, pseudo-native naming the
/// helper, a Map's, a Set's, argument count)
const COLL_DIRECT: &[(&str, &str, bool, bool, usize)] = &[
    ("get", "tsn2_collm_get", true, false, 1), ("set", "tsn2_collm_set", true, false, 2), ("has", "tsn2_collm_has", true, true, 1),
    ("delete", "tsn2_collm_del", true, true, 1), ("add", "tsn2_collm_sadd", false, true, 1),
];
/// Array.prototype methods written in C (rt/tsn2_obj.h tsn2_init_array_proto and the files it includes)
const ARR_DIRECT: &[(&str, &str)] = &[
    ("push", "tsn2_arr_push"), ("pop", "tsn2_arr_pop"), ("join", "tsn2_arr_join"), ("indexOf", "tsn2_arr_indexof2"), ("includes", "tsn2_arr_includes"),
    ("lastIndexOf", "tsn2_arr_lastindexof"), ("slice", "tsn2_arr_slice"), ("shift", "tsn2_arr_shift"), ("unshift", "tsn2_arr_unshift"), ("at", "tsn2_arr_at"),
];
/// Global functions called by name that LIR calls as the runtime's native (IPred::GNative; none reads its function object or
/// new.target: [[Call]] only)
const GLOBAL_FN_DIRECT: &[(&str, &str)] = &[
    ("parseInt", "tsn2_global_parseint"), ("parseFloat", "tsn2_global_parsefloat"), ("isNaN", "tsn2_global_isnan"), ("isFinite", "tsn2_global_isfinite"),
    ("String", "tsn2_str_call"), ("Number", "tsn2_number_call"), ("Boolean", "tsn2_boolean_call"),
];
/// Own methods of built-in global objects called by name (`G.k(args)`), the same way
const GOBJ_DIRECT: &[(&str, &str, &str)] = &[
    ("Array", "isArray", "tsn2_array_isarray"), ("Object", "keys", "tsn2_object_keys"), ("Object", "values", "tsn2_object_values"),
    ("Object", "entries", "tsn2_object_entries"), ("Number", "isInteger", "tsn2_number_isinteger"), ("Number", "isFinite", "tsn2_number_isfinite"),
    ("Number", "isNaN", "tsn2_number_isnan"), ("String", "fromCharCode", "tsn2_str_fromcharcode"), ("Date", "now", "tsn2_date_now"),
    ("JSON", "stringify", "tsn2_json_stringify"), ("JSON", "parse", "tsn2_json_parse"),
    // (one definition each, none reads its receiver: rt/tsn2_proxy.h, tsn2_lib_str.h, tsn2_date.h)
    ("Object", "hasOwn", "tsn2_object_hasown"), ("String", "fromCodePoint", "tsn2_str_fromcodepoint"), ("Date", "UTC", "tsn2_date_utc"),
    // (rt/tsn2_integ_lib.h: `Object.freeze(this)` ends the constructors of immutable value classes, once per instance)
    ("Object", "freeze", "tsn2_object_freeze"),
];
/// Math's value properties (non-writable, non-configurable numbers)
const MATH_CONSTS: &[&str] = &["E", "LN10", "LN2", "LOG10E", "LOG2E", "PI", "SQRT1_2", "SQRT2"];

/// `x / c` with c a constant integer, 1 <= c <= 2^53: (x, c) when `v` of `f` is defined that way
pub(super) fn div_const(f: &mir::Func, v: ValId) -> Option<(ValId, f64)> {
    let def = |x: ValId| f.blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == x).map(|i| &i.op);
    let Some(Op::Bin(BinOp::Div, a, b)) = def(v) else { return None };
    let Some(Op::Const(Const::Num(c))) = def(*b) else { return None };
    (c.fract() == 0.0 && *c >= 1.0 && *c <= 9007199254740992.0).then_some((*a, *c))
}
/// Math's functions of integers (docs/REPORT-v2num.md N5; `mathint=off` in TSN_V2_OPT: none of it): floor / ceil / trunc /
/// round of an integer is itself; abs, min, max of integers are integers; `Math.floor(x / c)` of an integer x (`quot`: x's
/// value and the constant c >= 1) is the integer floor division (lir_opt.rs int_div_const: the double quotient's integer part
/// is the integer quotient's), and so are `Math.trunc(x / c)` and `Math.ceil(x / c)` when x >= 0 (a negative x makes -0).
/// An integer range has no NaN and no -0, so the result has none.
pub(super) fn math_int(k: &str, args: &[AV], quot: Option<(AV, f64)>) -> Option<AV> {
    if !pspec::mathint() {
        return None;
    }
    let int = |a: &AV| a.only_num() && a.num.int;
    let r = match (k, args) {
        ("floor" | "ceil" | "trunc" | "round", [a]) if int(a) => a.num,
        ("abs", [a]) if int(a) => {
            let (lo, hi) = (a.num.lo.abs(), a.num.hi.abs());
            Range::new(if a.num.lo <= 0.0 && a.num.hi >= 0.0 { 0.0 } else { lo.min(hi) }, lo.max(hi))
        }
        ("min", [a, b]) if int(a) && int(b) => Range::new(a.num.lo.min(b.num.lo), a.num.hi.min(b.num.hi)),
        ("max", [a, b]) if int(a) && int(b) => Range::new(a.num.lo.max(b.num.lo), a.num.hi.max(b.num.hi)),
        ("floor" | "ceil" | "trunc", [_]) => {
            let (x, c) = quot?;
            if !int(&x) || (k != "floor" && x.num.lo < 0.0) {
                return None;
            }
            if k == "ceil" { Range::new((x.num.lo / c).ceil(), (x.num.hi / c).ceil()) } else { Range::new((x.num.lo / c).floor(), (x.num.hi / c).floor()) }
        }
        _ => return None,
    };
    r.int.then(|| AV::num(r))
}

impl G<'_> {
    /// The global a value of function `fi` is read from (`Op::Global`), when `v` is defined by one
    pub(super) fn global_name(&self, fi: u32, v: ValId) -> Option<&str> {
        self.funcs[fi as usize].blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).and_then(|i| match &i.op {
            Op::Global(n) => Some(n.as_str()),
            _ => None,
        })
    }
    /// the string constant value `v` of function `fi` is, when it is one
    pub(super) fn const_str(&self, fi: u32, v: ValId) -> Option<String> {
        self.funcs[fi as usize].blocks.iter().flat_map(|b| b.insts.iter()).find(|i| i.dst == v).and_then(|i| match &i.op {
            Op::Const(Const::Str(s)) => Some(s.clone()),
            _ => None,
        })
    }
    /// no write of `k` reached an unknown receiver, no defining built-in an unknown value
    pub(super) fn intact(&mut self, k: &str) -> bool {
        let ki = self.key(k);
        self.read(NK::Inh(INH_ALL)).is_empty() && self.read(NK::Inh(ki)).is_empty() && self.read(NK::Inh(INH_GALL)).is_empty() && self.read(NK::Inh(ki | INH_G_BIT)).is_empty()
    }
    /// `o.k(args)` where `o` is a built-in namespace object read from a global: the summary's result, None when not modeled
    pub(super) fn native_call(&mut self, fi: u32, o: ValId, k: &str, args: &[AV]) -> Option<AV> {
        let n = self.global_name(fi, o)?.to_string();
        if n == "Object" && matches!(k, "freeze" | "seal" | "preventExtensions") {
            return self.integrity_call(k, args);
        }
        // `Object.assign(target, ...sources)` (predict_copy.rs)
        if n == "Object" && k == "assign" {
            if !self.gobj_key_fixed(&n, k) {
                return None;
            }
            return self.copy_props(args.first()?, args.get(1..).unwrap_or(&[]), true);
        }
        if matches!(n.as_str(), "Object" | "Reflect") && matches!(k, "defineProperty" | "defineProperties") {
            // an array's element may become read-only / non-configurable (rt/tsn2_integ.h: per-element attributes):
            // its sites are marked `integ` (no unchecked element store); the call is an unknown one all the same
            for &s in &args.first().map(|a| a.objs.clone()).unwrap_or_default() {
                if matches!(self.sites[s as usize], SiteKind::Arr) && self.integ.insert(s) {
                    self.grew += 1;
                }
            }
            return None;
        }
        // `Object.hasOwn(o, k)`: ToObject(o), ToPropertyKey(k) (an object key runs its toString), then o's own-key lookup
        // ([[GetOwnProperty]]: code only on a Proxy, and a Proxy is no site); o's values go nowhere: it does not escape
        if n == "Object" && k == "hasOwn" {
            if pspec::all_off() || !self.gobj_key_fixed(&n, k) {
                return None;
            }
            if let Some(key) = args.get(1) {
                self.to_primitive(key);
            }
            return Some(AV::prim(P_BOOL));
        }
        // `Array.from(a)` of arrays of the program: a new array (this call's site) of their elements, read by the intact
        // array iterator (no own key on them: not unsealed; Array.prototype's members the lib's or sealed at run time)
        if n == "Array"
            && k == "from"
            && args.len() == 1
            && !pspec::all_off()
            && self.gobj_key_fixed(&n, k)
            && (self.opts.seal || !self.lib.by_key.is_empty())
            && let Some(&d) = self.site_at.get(&(fi, self.cur_dst))
            && matches!(self.sites[d as usize], SiteKind::Arr)
            && !args[0].top
            && args[0].prim == 0
            && !args[0].objs.is_empty()
            && args[0].objs.iter().all(|&s| matches!(self.sites[s as usize], SiteKind::Arr) && !self.esc[s as usize] && !self.unsealed[s as usize])
        {
            for s in args[0].objs.clone() {
                let e = self.read(NK::Elem(s));
                self.flow(NK::Elem(d), &e);
            }
            self.flow(NK::Elem(d), &AV::prim(P_UNDEF)); // (a hole of the source: an element undefined)
            return Some(AV::site(d));
        }
        if n != "Math" {
            // own methods of other global objects that the runtime calls directly (GOBJ_DIRECT): the result's kind
            let r = match (n.as_str(), k) {
                ("Number", "isInteger" | "isFinite" | "isNaN") | ("Array", "isArray") | ("ArrayBuffer", "isView") => AV::prim(P_BOOL),
                ("Date", "now") => AV::num(Range::ANY),
                ("String", "fromCharCode") => AV::prim(P_STR),
                _ => return None,
            };
            if pspec::all_off() || !self.gobj_key_fixed(&n, k) {
                return None;
            }
            if k == "fromCharCode" {
                // (ToNumber of each argument)
                for a in args {
                    self.to_primitive(a);
                }
            }
            return Some(r);
        }
        if !MATH_FNS.contains(&k) || !self.gobj_key_fixed("Math", k) {
            return None;
        }
        // (objects: ToNumber runs their valueOf / toString, unknown code; the result is a number all the same)
        for a in args {
            self.to_primitive(a);
        }
        // (Math.imul: ToInt32 of the product, an int32; Math.clz32: 0..32)
        Some(match k {
            _ if pspec::all_off() => AV::num(Range::ANY),
            "imul" => AV::num(Range::I32),
            "clz32" => AV::num(Range::new(0.0, 32.0)),
            _ => AV::num(Range::ANY),
        })
    }
    /// `Object.freeze(x)` / `Object.seal(x)` / `Object.preventExtensions(x)` of the built-in: x, which does not escape
    /// when it is an object literal, a class instance, a class prototype (whose class then allocates no instance with
    /// its keys unchecked: predict_class.rs `new_inst`, `inst_keys_proven`) or a function / class (its properties are
    /// written by the generic path only; freezing makes its static methods only more certain) (docs/design-v2-ir.md §3.5, the frozen fact): its keys, slots and
    /// values stay; its sites are marked `integ`: their hidden class changes (no prediction of the literal's class) and no
    /// prediction that a write or a new key succeeds. They are not unsealed: no key is added (a read-only parameter's
    /// rule still holds). Any other object (an array, a cell) escapes as in an unknown call; an array
    /// is marked `integ` too (no unchecked element store).
    fn integrity_call(&mut self, k: &str, args: &[AV]) -> Option<AV> {
        if pspec::all_off() || !self.gobj_key_fixed("Object", k) {
            return None;
        }
        let a = args.first().cloned().unwrap_or_else(|| AV::prim(P_UNDEF));
        if a.top {
            self.integ_level_unknown(); // (it may be an escaped array: predict_integ.rs)
            return Some(a);
        }
        for &s in &a.objs {
            if matches!(self.sites[s as usize], SiteKind::Obj(..) | SiteKind::Closure(_)) {
                if self.integ.insert(s) {
                    self.grew += 1;
                }
            } else {
                if matches!(self.sites[s as usize], SiteKind::Arr) {
                    self.integ.insert(s); // (escapes too; its element stores are not predicted)
                }
                self.escape(&AV::site(s));
            }
        }
        Some(a)
    }
    /// `F(args)` where F is a built-in conversion function read from a global (`Number(x)`, `String(x)`, `Boolean(x)`):
    /// the result's kind, None when not modeled
    pub(super) fn native_fn_call(&mut self, fi: u32, f: ValId, args: &[AV]) -> Option<AV> {
        let r = match self.global_name(fi, f)? {
            "Number" => AV::num(Range::ANY),
            "String" => AV::prim(P_STR),
            "Boolean" => AV::prim(P_BOOL),
            // (ToString / ToNumber of the argument first, like Number / String)
            "parseInt" | "parseFloat" if !pspec::all_off() => AV::num(Range::ANY),
            "isNaN" | "isFinite" if !pspec::all_off() => AV::prim(P_BOOL),
            // (ToPrimitive of the argument, then a BigInt or a throw)
            "BigInt" if !pspec::all_off() => AV::prim(P_BIG),
            _ => return None,
        };
        let n = self.global_name(fi, f)?.to_string();
        if !self.global_fixed(&n) {
            return None;
        }
        // (Number / String of an object run its valueOf / toString / Symbol.toPrimitive; Boolean runs nothing)
        for a in args {
            self.to_primitive(a);
        }
        Some(r)
    }
    /// `Math.k(x)` called directly as its C function (IPred::MathFn / MathFnV): Math and k intact (read only: the solve is done)
    pub(super) fn math_direct(&self, fi: u32, o: ValId, k: &str, argc: usize) -> Option<&'static str> {
        let f = match argc {
            1 => MATH_DIRECT,
            2 => MATH_DIRECT2,
            3..=MATH_FOLD_MAX if k == "min" || k == "max" => MATH_DIRECT2,
            _ => return None,
        }
        .iter()
        .find(|(n, _)| *n == k)?
        .1;
        if self.global_name(fi, o)? != "Math" {
            return None;
        }
        self.gobj_key_fixed_ro("Math", k).then_some(f)
    }
    /// `s.k(args)` called directly as String.prototype.k's native (IPred::StrNative): the receiver proven a string (not
    /// undefined / null: those throw through the generic path), the arguments primitives, String.prototype.k intact
    pub(super) fn str_direct(&self, o: &AV, k: &str, args: &[&AV]) -> Option<&'static str> {
        let f = STR_DIRECT.iter().find(|(n, _)| *n == k)?.1;
        if o.top || !o.objs.is_empty() || o.prim != P_STR || !args.iter().all(|a| a.primitive() && a.prim != 0) {
            return None;
        }
        self.str_fixed_ro(k).then_some(f)
    }
    /// `o.k(args)` whose receiver may be a string but is not proven one (IPred::StrMaybe: a run-time string test picks
    /// the native); any arguments (the native converts them as the generic call of it would: user code may run, checked
    /// after the call like any call)
    pub(super) fn str_direct_maybe(&self, o: &AV, k: &str, args: &[&AV]) -> Option<&'static str> {
        // (charCodeAt of one argument: the inline code-unit read behind the string-and-number test, lir_opt.rs CallNativeS;
        // on a proven string it is IPred::StrCharCode)
        let f = if k == "charCodeAt" && args.len() == 1 {
            if !o.top && o.objs.is_empty() && o.prim == P_STR && args[0].only_num() {
                return None; // (StrCharCode)
            }
            "tsn2_strp_charcodeat"
        } else {
            STR_DIRECT.iter().find(|(n, _)| *n == k)?.1
        };
        if !(o.top || o.prim & P_STR != 0) {
            return None;
        }
        self.str_fixed_ro(k).then_some(f)
    }
    /// `o.exec(s)` / `o.test(s)` on a receiver the solve does not know (a RegExp has no site): the native behind the test
    /// "a RegExp whose class is the one RegExp.prototype instances start with" (no own key but lastIndex; IPred::StrMaybe
    /// with a tsn2_rep_ native, lir_opt.rs CallNativeS), RegExp.prototype.k intact or pinned and never written by name
    pub(super) fn re_direct_maybe(&self, o: &AV, k: &str, args: &[&AV]) -> Option<&'static str> {
        let f = match k {
            "exec" => "tsn2_rep_exec",
            "test" => "tsn2_rep_test0",
            _ => return None,
        };
        if !o.top || args.len() != 1 || !self.named_kept_ro(k) || !self.named_kept_ro("exec") {
            return None;
        }
        // (test runs RegExp.prototype.exec: both fixed)
        (self.inh_empty(INH_ALL) || (self.inh_holds("RegExp.prototype", k) && self.inh_holds("RegExp.prototype", "exec"))).then_some(f)
    }
    /// `o.k(args)` with k an Array.prototype method written in C (ARR_DIRECT) on a receiver that may be an array (a proven
    /// array's push: IPred::ArrPush, matched first): the native behind the test "an array of Array.prototype with no own named key" (IPred::StrMaybe with a
    /// tsn2_arr_ native: lir_opt.rs CallNativeS), Array.prototype.k intact or pinned and never written by name
    pub(super) fn arr_direct_maybe(&self, o: &AV, k: &str) -> Option<&'static str> {
        let f = ARR_DIRECT.iter().find(|(n, _)| *n == k)?.1;
        let arr = |s: &u32| matches!(self.sites[*s as usize], SiteKind::Arr);
        if !(o.top || o.objs.iter().any(arr)) || !self.named_kept_ro(k) {
            return None;
        }
        (self.inh_empty(INH_ALL) || self.inh_holds("Array.prototype", k)).then_some(f)
    }
    /// `o.k(args)` with k a Number.prototype method of NUM_DIRECT on a receiver that may be a number (a number has no own
    /// key: the test at the call is the [[Get]]'s), Number.prototype.k intact or pinned and never written by name
    pub(super) fn num_direct_maybe(&self, o: &AV, k: &str) -> Option<&'static str> {
        let f = NUM_DIRECT.iter().find(|(n, _)| *n == k)?.1;
        if !(o.top || o.prim & P_NUM != 0) {
            return None;
        }
        (self.inh_empty(INH_ALL) || self.inh_holds("Number.prototype", k)).then_some(f)
    }
    /// `o.k(args)` with k a Map / Set method of COLL_DIRECT on a receiver the solve does not know (a collection has no site):
    /// the table read behind the test "a Map / Set whose class is the one Map.prototype / Set.prototype instances start with"
    /// (no own key; IPred::StrMaybe with a tsn2_collm_ name, lir_opt.rs CallNativeS: tsn2p_cm_*), the methods of every
    /// collection the test admits intact or pinned and never written by name
    pub(super) fn coll_direct_maybe(&self, o: &AV, k: &str, nargs: usize) -> Option<&'static str> {
        let &(_, f, map, set, n) = COLL_DIRECT.iter().find(|c| c.0 == k)?;
        if !o.top || nargs != n {
            return None;
        }
        let ok = (!map || self.inh_holds("Map.prototype", k)) && (!set || self.inh_holds("Set.prototype", k));
        ok.then_some(f)
    }
    /// `o.k(args)` with k a DataView.prototype numeric read method (DV_GET): inline read behind plain-DataView test
    /// (`tsn2_isdv0`), DataView.prototype.k intact (sealed / pinned and never written by name)
    pub(super) fn dv_get_maybe(&self, o: &AV, k: &str, nargs: usize) -> Option<u32> {
        let &(_, ek) = DV_GET.iter().find(|d| d.0 == k)?;
        let ok_n = if ek <= 1 { nargs == 1 } else { nargs == 1 || nargs == 2 };
        if !ok_n || !(o.top || o.objs.iter().any(|s| self.cls.dv_sites.contains(s))) {
            return None;
        }
        self.inh_holds("DataView.prototype", k).then_some(ek)
    }
    /// `o.k(args)` with k a Date.prototype method of DATE_DIRECT on a receiver the solve does not know (a Date has no
    /// site: it is never proven): the native `tsn2_datep_<k>` behind the plain-Date test (IPred::DateMaybe), Date.prototype.k
    /// pinned and never written by name
    pub(super) fn date_direct_maybe(&self, o: &AV, k: &str, args: &[&AV]) -> Option<&'static str> {
        let f = DATE_DIRECT.iter().find(|(n, _)| *n == k)?.1;
        if !o.top || !args.iter().all(|a| a.primitive() && a.prim != 0) {
            return None;
        }
        self.inh_holds("Date.prototype", k).then_some(f)
    }
    /// THE query point for "own key `key` of built-in object `obj` is the original built-in wherever the code reads it"
    /// (2026-12-09). `obj`: "global" (a global binding), "String.prototype", "Date.prototype", or a global object's
    /// name ("Math", "JSON", …). Every direct call / constant global read of this lane asks only this (plus, for the
    /// any-key fast path, the solve's INH facts when they happen to hold).
    /// One mechanism (opt `seal`, rt/tsn2_closed.h): the built-in prototypes, constructors and global objects are sealed
    /// at run time, so an own key of one holds unless the exception table has that key (predict_seal.rs: the facts of its
    /// keys are void from the start of the solve, which `named_kept_ro` reads). The global object itself is not sealed
    /// (programs define globals): a global binding the code relies on is pinned at start (pins.rs, `pin`), and so is, without
    /// `seal`, each listed key of the other objects (a later write or delete stops the program).
    pub(super) fn inh_holds(&self, obj: &str, key: &str) -> bool {
        if !self.named_kept_ro(key) {
            return false;
        }
        if self.opts.seal && obj != "global" {
            return true;
        }
        if !self.opts.pin {
            return false;
        }
        let listed = match obj {
            "global" => pins::GLOBALS.contains(&key),
            "String.prototype" => pins::STR_METHODS.contains(&key),
            "Date.prototype" => DATE_DIRECT.iter().any(|d| d.0 == key),
            "Number.prototype" => NUM_DIRECT.iter().any(|d| d.0 == key),
            "Map.prototype" => COLL_DIRECT.iter().any(|c| c.0 == key && c.2),
            "Set.prototype" => COLL_DIRECT.iter().any(|c| c.0 == key && c.3),
            "RegExp.prototype" => key == "exec" || key == "test",
            "Array.prototype" => ARR_DIRECT.iter().any(|d| d.0 == key),
            "Math" => MATH_FNS.contains(&key) || GOBJ_DIRECT.iter().any(|g| g.0 == "Math" && g.1 == key),
            n => GOBJ_DIRECT.iter().any(|g| g.0 == n && g.1 == key),
        };
        if listed {
            pins::add(if obj == "global" { key.to_string() } else { format!("{obj}.{key}") });
        }
        listed
    }
    /// a node of the solve is empty (after the solve: no dependency is recorded)
    fn inh_empty(&self, k: u32) -> bool {
        self.nid.get(&NK::Inh(k)).is_none_or(|&n| self.nodes[n as usize].is_empty())
    }
    /// no write the solve sees may have given key `k` to an unknown receiver (by name: `x.k = v`, `defineProperty(x, "k", d)`)
    fn named_kept_ro(&self, k: &str) -> bool {
        self.key_ix.get(k).is_none_or(|&ki| self.inh_empty(ki) && self.inh_empty(ki | INH_G_BIT) && self.inh_empty(ki | INH_ACC_BIT))
    }
    /// String.prototype.k is the built-in on every string receiver: intact, or pinned (pins.rs; a write the solve cannot
    /// follow may only have reached it in a way main's pin stops). After the solve.
    pub(super) fn str_fixed_ro(&self, k: &str) -> bool {
        if !self.named_kept_ro(k) {
            return false;
        }
        self.inh_empty(INH_ALL) || self.inh_holds("String.prototype", k)
    }
    /// `n.k(args)` on a receiver that is only numbers (undefined / null throw: they add nothing), Number.prototype intact
    /// for k (no write of the key to an unknown receiver, no defining built-in reached an unknown value: `str_fixed`'s facts;
    /// no pins), primitive arguments (no valueOf / toString of theirs runs): the built-in's result kind. None: not modeled
    /// (the generic path: the arguments escape, the result is Top).
    pub(super) fn number_method(&mut self, o: &AV, k: &str, args: &[AV]) -> Option<AV> {
        if o.top || !o.objs.is_empty() || o.prim & !(P_UNDEF | P_NULL) != P_NUM || !args.iter().all(|a| a.primitive()) {
            return None;
        }
        let r = match k {
            "toString" | "toFixed" | "toPrecision" | "toExponential" | "toLocaleString" => AV::prim(P_STR),
            "valueOf" => AV::num(Range::ANY),
            _ => return None,
        };
        let ki = self.key(k);
        if !self.read(NK::Inh(ki)).is_empty() || !self.read(NK::Inh(ki | INH_ACC_BIT)).is_empty() || !self.read(NK::Inh(INH_ALL)).is_empty() {
            return None;
        }
        Some(r)
    }
    /// the same while the solve runs (the facts read are dependencies of the instruction being evaluated)
    pub(super) fn str_fixed(&mut self, k: &str) -> bool {
        let ki = self.key(k);
        if !self.read(NK::Inh(ki)).is_empty() || !self.read(NK::Inh(ki | INH_ACC_BIT)).is_empty() {
            return false;
        }
        if self.read(NK::Inh(INH_ALL)).is_empty() {
            return true;
        }
        let pin = self.opts.pin && !self.opts.seal && pins::STR_METHODS.contains(&k);
        if pin {
            pins::add(format!("String.prototype.{k}"));
        }
        pin
    }
    /// `global_fixed_ro` while the solve runs (the facts read are dependencies of the instruction being evaluated): the
    /// global binding `n` is the built-in one — intact, or no write the solve sees names it and it is pinned (pins.rs: a
    /// write the solve cannot follow stops the program). The result facts of `Math.floor(x)` / `Number(x)` then hold in
    /// programs whose computed-key writes may reach anything (docs/REPORT-v2int.md R2.3). The pin itself: `pin_natives`.
    pub(super) fn global_fixed(&mut self, n: &str) -> bool {
        if self.global_intact(n) {
            return true;
        }
        if !self.opts.pin || pspec::all_off() || !pins::GLOBALS.contains(&n) || !self.named_kept(n) {
            return false;
        }
        true
    }
    /// `gobj_key_fixed_ro` while the solve runs: own key `k` of the built-in global object `n` is the built-in.
    pub(super) fn gobj_key_fixed(&mut self, n: &str, k: &str) -> bool {
        if self.global_intact(n) && self.intact(k) {
            return true;
        }
        let listed = match n {
            "Math" => MATH_FNS.contains(&k) || GOBJ_DIRECT.iter().any(|g| g.0 == "Math" && g.1 == k),
            _ => GOBJ_DIRECT.iter().any(|g| g.0 == n && g.1 == k),
        };
        listed && self.global_fixed(n) && self.named_kept(k)
    }
    /// After the solve: the pins that `global_fixed` / `gobj_key_fixed` relied on for the instructions of function `fi`
    /// (`Math.k(...)`, `Math.K`, `Number(x)` / `String(x)` / `Boolean(x)`). The solve itself adds none: a fact it used and
    /// then gave up (a write by name found later) must leave no pin behind.
    pub(super) fn pin_natives(&self, fi: u32) {
        if !self.opts.pin || pspec::all_off() {
            return;
        }
        for i in self.funcs[fi as usize].blocks.iter().flat_map(|b| b.insts.iter()) {
            match &i.op {
                Op::CallMethod(o, k, ..) if MATH_FNS.contains(&k.as_str()) && self.global_name(fi, *o) == Some("Math") => {
                    let _ = self.gobj_key_fixed_ro("Math", k);
                }
                Op::GetProp(o, k) if MATH_CONSTS.contains(&k.as_str()) && self.global_name(fi, *o) == Some("Math") => {
                    let _ = self.global_fixed_ro("Math");
                }
                Op::CallMethod(o, k, ..) if self.global_name(fi, *o).is_some_and(|n| GOBJ_DIRECT.iter().any(|g| g.0 == n && g.1 == k)) => {
                    let _ = self.gobj_key_fixed_ro(self.global_name(fi, *o).unwrap(), k);
                }
                Op::Call(f, ..) => {
                    if let Some(n) = self.global_name(fi, *f).filter(|n| GLOBAL_FN_DIRECT.iter().any(|g| g.0 == *n)) {
                        let _ = self.global_fixed_ro(n);
                    }
                }
                _ => {}
            }
        }
    }
    /// `named_kept_ro` while the solve runs
    pub(super) fn named_kept(&mut self, k: &str) -> bool {
        let ki = self.key(k);
        self.read(NK::Inh(ki)).is_empty() && self.read(NK::Inh(ki | INH_G_BIT)).is_empty() && self.read(NK::Inh(ki | INH_ACC_BIT)).is_empty()
    }
    /// the global binding `n` is the built-in one: no write the solve sees names it, and no computed-key write may have
    /// reached the global object — or it is pinned. After the solve.
    pub(super) fn global_fixed_ro(&self, n: &str) -> bool {
        if !self.named_kept_ro(n) {
            return false;
        }
        let all = self.inh_empty(INH_ALL) && self.inh_empty(INH_GALL) && self.inh_empty(INH_GLOBAL);
        all || self.inh_holds("global", n)
    }
    /// own key `k` of the built-in global object `n` (`Math.floor`) is the built-in: as global_fixed_ro, for the binding and
    /// for the key. After the solve.
    pub(super) fn gobj_key_fixed_ro(&self, n: &str, k: &str) -> bool {
        if !self.global_fixed_ro(n) || !self.named_kept_ro(k) {
            return false;
        }
        let all = self.inh_empty(INH_ALL) && self.inh_empty(INH_GALL) && self.key_ix.get(n).is_none_or(|&ni| self.inh_empty(ni | INH_GOBJ_BIT));
        all || self.inh_holds(n, k)
    }
    /// `f(args)` with `f` a global function of GLOBAL_FN_DIRECT read by name (`k` None), or `o.k(args)` with `o` a global
    /// object of GOBJ_DIRECT read by name: its native when the binding (and the key) is the built-in (pinned, pins.rs).
    /// After the solve.
    pub(super) fn global_direct(&self, fi: u32, v: ValId, k: Option<&str>) -> Option<&'static str> {
        let n = self.global_name(fi, v)?;
        let f = match k {
            None => GLOBAL_FN_DIRECT.iter().find(|g| g.0 == n)?.1,
            Some(k) => GOBJ_DIRECT.iter().find(|g| g.0 == n && g.1 == k)?.2,
        };
        let ok = match k {
            None => self.global_fixed_ro(n),
            Some(k) => self.gobj_key_fixed_ro(n, k),
        };
        ok.then_some(f)
    }
    /// `o.k` of a built-in namespace object: the constant's kind, None when not modeled
    pub(super) fn native_get(&mut self, fi: u32, o: ValId, k: &str) -> Option<AV> {
        if self.global_name(fi, o)? != "Math" || !MATH_CONSTS.contains(&k) {
            return None;
        }
        // (the constants are not writable and not configurable: only the binding can change)
        ((self.global_intact("Math") && self.intact(k)) || self.global_fixed("Math")).then(|| AV::num(Range::ANY))
    }
}

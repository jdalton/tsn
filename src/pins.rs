//! Built-ins the compiled code relies on (TSN_V2_OPT `pin`, on by default; docs/REPORT-v2static.md).
//!
//! The whole-program solve keeps "built-in prototype" facts (`NK::Inh`, predict_inh.rs): a write the solve cannot follow (a
//! computed key on an unknown receiver, a defining built-in that reached an unknown value) makes every key of every built-in
//! unknown (`INH_ALL`), and most real programs have one. Then `s.indexOf(x)` on a proven string, `Math.floor(x)` or a read of
//! the global `Math` stay generic: the method cache / global cache test on every execution.
//!
//! A pin is a property of a built-in object that the compiled code takes as fixed: a global binding (`Math`, `parseInt`), a
//! String.prototype method that has a C native, an own method of Math. The solve uses a pin where a write it cannot follow
//! would otherwise make the key unknown; it never uses one for a key that some write it does see may change (`NK::Inh(ki)`:
//! the program writes that name somewhere the solve cannot place). At run time main marks every pinned property
//! (rt/tsn2_gwatch.h `tsn2_pin`): a write, definition or deletion that reaches one anyway stops the program with a message
//! instead of running on the old value. That is the closed-world contract: the program, not the built-ins, is what changes.
//!
//! The set of pins a build used is collected here while the solve runs; main pins exactly those (paths from the global
//! object: `Math`, `Math.floor`, `String.prototype.indexOf`).
use std::collections::BTreeSet;
use std::sync::RwLock;

/// Global bindings that may be pinned: defined by the C runtime before any module runs, never by a lib module
/// (nodelib::GLOBALS are not here). The runtime has a variable for each (`tsn2_gp_<name>`, rt/tsn2_gwatch.h): a read of a
/// pinned binding is a load of it.
pub const GLOBALS: &[&str] = &[
    "Array", "BigInt", "Boolean", "Date", "JSON", "Map", "Math", "Number", "Object", "Set", "String", "Symbol", "WeakMap", "WeakSet", "decodeURIComponent",
    "encodeURIComponent", "isFinite", "isNaN", "parseFloat", "parseInt",
];

/// String.prototype methods that are C natives of the runtime (rt/tsn2_lib_str.h `tsn2_string_ctor_init`) and may be pinned
pub const STR_METHODS: &[&str] = &[
    "at", "charAt", "charCodeAt", "codePointAt", "concat", "endsWith", "includes", "indexOf", "lastIndexOf", "match", "padEnd", "padStart", "repeat", "replace",
    "replaceAll", "search", "slice", "split", "startsWith", "substr", "substring", "toLowerCase", "toString", "toUpperCase", "trim", "trimEnd", "trimStart", "valueOf",
];

static USED: RwLock<BTreeSet<String>> = RwLock::new(BTreeSet::new());

/// the solve relied on `path` (a global binding, or `<global>.<key>`, or `<global>.prototype.<key>`)
pub fn add(path: String) {
    if USED.read().unwrap().contains(path.as_str()) {
        return;
    }
    USED.write().unwrap().insert(path);
}

pub fn add_str(path: &str) {
    if USED.read().unwrap().contains(path) {
        return;
    }
    USED.write().unwrap().insert(path.to_string());
}

/// the C main pins (rt/tsn2_gwatch.h): one call per pinned path, globals first (their variables are set from them)
pub fn main_c() -> String {
    let used = USED.read().unwrap();
    if used.is_empty() {
        return String::new();
    }
    let mut o = String::new();
    for p in used.iter() {
        if !p.contains('.') {
            o.push_str(&format!("  tsn2_gp_{p} = tsn2_pin_global(\"{p}\");\n"));
        }
    }
    for p in used.iter().filter(|p| p.contains('.')) {
        o.push_str(&format!("  tsn2_pin_path(\"{p}\");\n"));
    }
    o
}

/// Array.prototype methods taking a callback that predict.rs inlines (guarded) at call sites (IPred::ProtoG).
pub const ARR_CB: &[&str] = &["every", "filter", "find", "findIndex", "forEach", "map", "reduce", "some"];

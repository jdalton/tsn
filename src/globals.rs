//! The global object's names (docs/design-v2-ir.md §8.5): a free identifier that names one of these lowers to [[Get]] on the
//! runtime's global object (`EK::Global`), and everything after that is the ordinary [[Get]] / [[Call]] / [[Construct]] path —
//! no call site is special-cased by name. The list must match what rt/tsn2_lib.h (and tsn2_exc.h / tsn2_async.h:
//! AggregateError, Promise, timers, queueMicrotask) installs on the global object. Free names outside it are read from the
//! global object too (a ReferenceError at run time when missing: hir_lib.rs); the list documents what the runtime provides
//! (sorted: see the test below).
pub const GLOBALS: &[&str] = &[
    "AggregateError", "Array", "BigInt", "Boolean", "Date", "Error", "EvalError", "FinalizationRegistry", "Function", "Infinity", "Iterator", "JSON", "Map", "Math", "NaN",
    "Number", "Object", "Promise", "Proxy", "RangeError", "ReferenceError", "Reflect", "RegExp", "Set", "String", "Symbol",
    "SyntaxError", "TypeError", "URIError", "WeakMap", "WeakRef", "WeakSet", "clearImmediate", "clearInterval", "clearTimeout",
    "console", "decodeURI", "decodeURIComponent", "encodeURI", "encodeURIComponent", "escape", "global", "globalThis", "isFinite",
    "isNaN", "parseFloat", "parseInt", "performance", "queueMicrotask", "setImmediate", "setInterval", "setTimeout", "undefined",
    "unescape",
];

pub fn is_global(name: &str) -> bool {
    GLOBALS.binary_search(&name).is_ok()
}

#[cfg(test)]
mod tests {
    #[test]
    fn sorted() {
        let mut v = super::GLOBALS.to_vec();
        v.sort();
        assert_eq!(v, super::GLOBALS);
    }
}

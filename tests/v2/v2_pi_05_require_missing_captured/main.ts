// require() of an optional package that is not installed, in a try block whose closure captures the binding (ws's
// buffer-util.js / validation.js): the require throws MODULE_NOT_FOUND at run time; the catch keeps the fallback.
export {};
import w from "wsx";
console.log(w.mask(1), w.err);

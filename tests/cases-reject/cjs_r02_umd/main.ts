// expect-error: module.exports assigned inside a function, a condition or an expression
import lib from "./umd.js";
console.log(lib());

// expect-error: require(…) of a module chosen at run time (the specifier is not a string literal) is not supported
import pick from "./pick.js";
console.log(pick("a"));

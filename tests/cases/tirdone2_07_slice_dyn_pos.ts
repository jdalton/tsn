// Array .slice positions that are dynamic values (untyped JS: grapheme-splitter's `all.slice(previousNonExtendIndex + 1, -1)`,
// picomatch's `value.slice(2, -1)` on an untyped receiver): undefined is "not passed", anything else is ToNumber.
function f(all: number[], k: any) { return all.slice(k + 1, -1); }
console.log(f([1, 2, 3, 4, 5], 0).join(","));
function g(s: any, i: any, j: any) { return s.slice(i, j); }
console.log(g("hello", 1, 3), g([1, 2, 3], 1, undefined).join(","), g([1, 2, 3], null, "2").join(","));
console.log(g([4, 5, 6, 7], "x", 2).join(","), g(["a", "b", "c"], -2, undefined).join(","));
function h(str: string, a: any) { return str.slice(a, a + 2) + str.substring(a) + str.charAt(a); }
console.log(h("abcdef", 1));

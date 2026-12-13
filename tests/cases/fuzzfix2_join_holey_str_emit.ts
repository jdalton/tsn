// tsn-build-env: TSN_TS_BUILTINS=0
// Same as fuzzfix2_join_holey_str.ts, through the compiler's own C emitters.
// join on an array with holes left by `arr.length = n`: a hole is undefined, i.e. the empty string. The TypeScript join (lib/js/array.ts)
// tested `e !== undefined`, which is folded to true for string elements, and appended the hole's undefined marker (segfault).
const s: string[] = ["x"];
s.length = 3;
console.log(JSON.stringify(s.join("-")), JSON.stringify(s.join()));
const n: number[] = [1.5];
n.length = 2;
console.log(n.join("|"), String(n));
const b: boolean[] = [true];
b.length = 2;
console.log(b.join("/"));
s[1] = "y";
console.log(s.join("-"));

// tsn-build-env: TSN_TS_BUILTINS=0
// Same as fuzz2_concat_holes.ts, through the compiler's own C emitters (the TypeScript built-ins in lib/js/array.ts are off).
// Fuzz2 root cause 5 (2 repros): concat with a holey argument turned the holes into undefined elements, so filter / flatMap visited
// them. concat keeps holes (HasProperty), and filter / forEach / some / every / reduce / flat / flatMap skip them, like Node.
const a: number[] = [0];
a.length = 3;
console.log(JSON.stringify(([] as number[]).concat(a).filter(() => true)));
const b: number[] = [-0, -0];
b.length = 3;
console.log(JSON.stringify(([1] as number[]).concat(b).flatMap((x) => [x, x])));
// holey receiver, holey argument in the middle, values after it
const c: number[] = [7, 8];
c.length = 4;
const d = c.concat([9], a, [10]);
let seen = 0;
d.forEach(() => { seen++; });
console.log(d.length, seen, JSON.stringify(d), Object.keys(d).join(","));
console.log(d.some((x) => x === undefined), d.every((x) => x !== undefined), d.reduce((s, x) => s + x, 0));
console.log(JSON.stringify(d.filter((x, i) => i % 2 === 0)), JSON.stringify([d, [1, 2]].flat().filter((x) => true)));
console.log(JSON.stringify(d.flatMap((x) => [x])), d.findIndex((x) => x === undefined), d.find((x) => x === undefined));
// strings
const s: string[] = ["x"];
s.length = 2;
const t = ["y"].concat(s, ["z"]);
console.log(t.length, JSON.stringify(t.filter((v) => true)), t.join("-"));
// filling the holes afterwards makes them values again
const e = ([] as number[]).concat(a);
e[1] = 5;
console.log(JSON.stringify(e.filter(() => true)), Object.keys(e).join(","));

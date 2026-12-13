// A user property called `tag_` (the C name of a union group's variant tag) is an ordinary property outside union groups:
// Object.keys, spread and JSON must keep it (WS8: group roles come from the group registry, not the field name).
const o = { tag_: 5, b: "x" };
console.log(JSON.stringify(o), Object.keys(o).join(","), "tag_" in o);
const p: { tag_: number; b: string } = { tag_: 1, b: "x" };
const q = { ...p, c: 2 };
console.log(JSON.stringify(q), Object.keys(q).join(","));
type A = { kind: "a"; n: number };
type B = { kind: "b"; s: string };
const xs: (A | B)[] = [{ kind: "a", n: 7 }, { kind: "b", s: "s" }];
for (const x of xs) console.log(x.kind === "a" ? x.n : x.s, JSON.stringify(x));

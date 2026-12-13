// Properties keyed by a const unique symbol in object types (the openai SDK's brand fields and
// `ClientOptions & { [inheritedDataResidencySelection]?: boolean }`): declared, written in literals, read, tested
// with `in`, destructured (with default and rest), spread, and never enumerated by JSON / Object.keys / for-in.
const brand: unique symbol = Symbol("brand");
const flag = Symbol("flag");
interface Branded {
  readonly [brand]: true;
  name: string;
}
const t: Branded = { [brand]: true, name: "a" };
console.log(t[brand], t.name, Object.keys(t).join(","), JSON.stringify(t));
type Opts = { x: number; [flag]?: boolean };
const o1: Opts = { x: 1 };
const o2: Opts = { x: 2, [flag]: true };
console.log(o1[flag], o2[flag], flag in o1, flag in o2, JSON.stringify(o2));
const { [flag]: f1 = false, ...rest1 } = o1;
const { [flag]: f2 = false, ...rest2 } = o2;
console.log(f1, f2, JSON.stringify(rest1), JSON.stringify(rest2));
const spread: Opts = { ...o2, x: 3 };
console.log(spread[flag], spread.x);
// (spreading o2, whose [flag] holds a value, into a dictionary stops: cases-reject/m3b_u01_sym_spread_dict, codegen/symdict.rs)
const rec: Record<string, unknown> = { ...o1 };
console.log(Object.keys(rec).join(","), JSON.stringify(rec));
for (const k in o2) console.log("key", k);
console.log(Object.entries(o2).length, Object.values(o2).join());
o1[flag] = false;
console.log(o1[flag], flag in o1);
// a union of object types sharing one struct (a union group), one variant carrying the brand
type Shape = { kind: "a"; [brand]: true; n: number } | { kind: "b"; s: string };
function show(v: Shape): string {
  return v.kind === "a" ? `a ${v[brand]} ${v.n}` : `b ${v.s}`;
}
const shapes: Shape[] = [{ kind: "a", [brand]: true, n: 1 }, { kind: "b", s: "x" }];
console.log(shapes.map(show).join(" | "), JSON.stringify(shapes));

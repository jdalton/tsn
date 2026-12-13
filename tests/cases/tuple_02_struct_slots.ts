// Heterogeneous tuples used only as tuples (codegen/tuple.rs): a struct with one typed field per slot. Slot reads by constant
// index, length, array destructuring, a union of tuples of one arity (`[Rgb, string] | [null, undefined]`), tuples in arrays and
// object fields, functions kept in slots (identity), a written slot (by pointer) and a nullable tuple.
type Rgb = { r: number; g: number; b: number };
type Parser = [(s: string) => Rgb | null, string];
const hex = (s: string): Rgb | null => (s[0] === "#" && s.length === 4 ? { r: parseInt(s[1], 16), g: parseInt(s[2], 16), b: parseInt(s[3], 16) } : null);
const named = (s: string): Rgb | null => (s === "red" ? { r: 15, g: 0, b: 0 } : null);
const parsers: Parser[] = [[hex, "hex"], [named, "name"]];
function parse(s: string): [Rgb, string] | [null, undefined] {
  for (let i = 0; i < parsers.length; i++) {
    const r = parsers[i][0](s);
    if (r) return [r, parsers[i][1]];
  }
  return [null, undefined];
}
let acc = 0;
for (let i = 0; i < 3000; i++) {
  const [c, f] = parse(i % 3 === 0 ? "#a5f" : i % 3 === 1 ? "red" : "x");
  acc += c ? c.r + c.g + c.b + (f ?? "").length : -1;
}
const p = parse("#123");
console.log(acc, p.length, p[0] ? p[0].g : -1, p[1], parse("nope")[1], parse("nope")[0] === null);
console.log(parsers[0][0] === hex, parsers[1][1], parsers.length, parsers[0].length);
// a written slot: stored by pointer, writes seen through every alias
type Entry = [string, number];
const e1: Entry = ["a", 1];
const alias = e1;
alias[1] += 41;
e1[0] = "b";
console.log(e1[0], e1[1], alias[0], alias === e1);
// in an object field and an optional tuple
interface Holder { name: string; pair: Entry; extra?: Entry }
const h: Holder = { name: "h", pair: ["x", 2] };
function sumPair(e: Entry | undefined): number { return e ? e[1] + e[0].length : 0; }
console.log(sumPair(h.pair), sumPair(h.extra), sumPair(undefined));
h.extra = ["yy", 3];
console.log(sumPair(h.extra));
// returned from a function and destructured with holes
function minmax(xs: number[]): [number, number, string] {
  let lo = Infinity, hi = -Infinity;
  for (const x of xs) { if (x < lo) lo = x; if (x > hi) hi = x; }
  return [lo, hi, `${xs.length} items`];
}
const [lo, , label] = minmax([3, 9, -2, 7]);
const mm = minmax([1]);
console.log(lo, label, mm[0] + mm[1], mm[2]);
// tuples in an array, iterated with for-of and destructured
const pairs: Array<[string, boolean]> = [["on", true], ["off", false]];
let s = "";
for (const [k, v] of pairs) s += v ? k.toUpperCase() : k;
pairs.push(["maybe", true]);
console.log(s, pairs.length, pairs[2][0], pairs.filter((q) => q[1]).length);

// String / Number / Boolean as first-class function values stored in objects and called through them
// (openai's internal/qs/stringify.ts: `{ brackets(p) {…}, comma: 'comma', indices(p, k) {…}, repeat: String }`).
const array_prefix_generators = {
  brackets(prefix: PropertyKey) {
    return String(prefix) + "[]";
  },
  comma: "comma",
  indices(prefix: PropertyKey, key: string) {
    return String(prefix) + "[" + key + "]";
  },
  repeat(prefix: PropertyKey) {
    return String(prefix);
  },
};
const gens2 = {
  brackets(prefix: PropertyKey) {
    return String(prefix) + "[]";
  },
  repeat: String,
};
type Fmt = "brackets" | "indices" | "repeat";
const pick = (f: Fmt) => (f === "indices" ? array_prefix_generators.indices : f === "brackets" ? array_prefix_generators.brackets : array_prefix_generators.repeat);
console.log(pick("indices")("a", "0"), pick("brackets")("a", "x"), pick("repeat")("a", "x"), array_prefix_generators.comma);
console.log(gens2.repeat("a"), gens2.repeat(12), gens2.brackets("b"), typeof gens2.repeat);
const convs: { s: (v: unknown) => string; n: (v: unknown) => number; b: (v: unknown) => boolean } = { s: String, n: Number, b: Boolean };
console.log(convs.s(null), convs.n("0x10"), convs.n(""), convs.b(0), convs.b("x"), convs.s([1, [2, 3]]), convs.n(" 7 "));
const list = [String, String];
console.log(list.map((f) => f(true)).join("|"), [1, 2].map(String).concat(["x"].map(String)).join(","));
let chosen: (v: unknown) => string = String;
chosen = (v) => `<${String(v)}>`;
console.log(chosen(1), [undefined, null, 1.5].map(String).join(","), [Number, Number].length);

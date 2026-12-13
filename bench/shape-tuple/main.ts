// Heterogeneous tuples as typed structs (codegen/tuple.rs) and an immediately indexed array literal as a stack array:
// colord's parse loop (`[parser, name][]`, a `[Rgb, string] | [null, undefined]` result) and hsvaToRgba's `[v, c, b][i]`.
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
function channel(v: number, c: number, b: number, m: number): number {
  return [v, c, b, b, c, v][m];
}
const inputs = ["#a5f", "red", "x", "#123"];
let acc = 0;
const t0 = Date.now();
for (let i = 0; i < 3000000; i++) {
  const [c, f] = parse(inputs[i & 3]);
  acc += c ? c.r + c.g + c.b + (f ?? "").length : -1;
  acc += channel(i & 7, 2, 3, i % 6);
}
console.log(acc);
console.error("ms", Date.now() - t0);

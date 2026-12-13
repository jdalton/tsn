// Functions kept in heterogeneous tuples ([parser, name]: the tuple is an array of dynamic values) called right away with a typed
// signature (colord's parse): the adapted callee is boxed on the stack (tsn_fn_adapt_call); identity of stored ones unchanged.
type Rgb = { r: number; g: number; b: number };
type Parser = [(s: string) => Rgb | null, string];
const hex = (s: string): Rgb | null => (s[0] === "#" && s.length === 4 ? { r: parseInt(s[1], 16), g: parseInt(s[2], 16), b: parseInt(s[3], 16) } : null);
const named = (s: string): Rgb | null => (s === "red" ? { r: 15, g: 0, b: 0 } : null);
const parsers: Parser[] = [[hex, "hex"], [named, "name"]];
function parse(s: string): [Rgb | null, string | undefined] {
  for (let i = 0; i < parsers.length; i++) {
    const r = parsers[i][0](s);
    if (r) return [r, parsers[i][1]];
  }
  return [null, undefined];
}
let acc = 0;
for (let i = 0; i < 1000; i++) { const [c, f] = parse(i % 3 === 0 ? "#a5f" : i % 3 === 1 ? "red" : "x"); acc += c ? c.r + c.g + c.b + (f ?? "").length : -1; }
console.log(acc, JSON.stringify(parse("#123")), parse("nope")[1]);
const keep = parsers[0][0];
console.log(keep === parsers[0][0], typeof parsers[1][0]);

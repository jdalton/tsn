// Compiler side (for w-perf): the two places where colord is 1.9x slower than Node are not problems in the runtime library.
// 1) A fixed-shape object (struct) passed as Record<string, unknown>: every call converts it into a dictionary of dynamic values (tsn_dyn_rec_dyn -> tsn_map_set_k),
//    and the called function looks up the dictionary by name and converts the dynamic value back to a number. In colord, colord(hsla object) -> parsers.object tries them one by one, taking ~25% of the instructions.
// 2) An array literal in a function is only used to fetch one element by index ([v, c, b, b, d, v][module]): each time it is tsn_arr_new + 6 pushes.
type InputObject = Record<string, unknown>;
interface Rgba { r: number; g: number; b: number; a: number }
const isPresent = (v: unknown): boolean => v !== undefined && v !== null;
function parseRgba({ r, g, b, a = 1 }: InputObject): Rgba | null {
  if (!isPresent(r) || !isPresent(g) || !isPresent(b)) return null;
  return { r: Number(r), g: Number(g), b: Number(b), a: Number(a) };
}
function parseHsva({ h, s, v, a = 1 }: InputObject): Rgba | null {
  if (!isPresent(h) || !isPresent(s) || !isPresent(v)) return null;
  const hh = Math.floor((Number(h) / 360) * 6), m = hh % 6, vv = Number(v) / 100, ss = Number(s) / 100;
  const lo = vv * (1 - ss);
  return { r: [vv, lo, lo, lo, vv, vv][m] * 255, g: [lo, vv, vv, lo, lo, lo][m] * 255, b: [lo, lo, lo, vv, vv, lo][m] * 255, a: Number(a) };
}
const parsers: ((o: InputObject) => Rgba | null)[] = [parseRgba, parseHsva];
function parse(o: InputObject): Rgba | null {
  for (let i = 0; i < parsers.length; i++) { const r = parsers[i](o); if (r) return r; }
  return null;
}
const t0 = Date.now();
let acc = 0;
for (let i = 0; i < 1000000; i++) {
  const hsv = { h: i % 360, s: 50 + (i % 50), v: 40 + (i % 60), a: 1 };
  const c = parse(hsv);
  if (c) acc += c.r + c.g + c.b;
}
console.log(Math.round(acc));
console.error("ms", Date.now() - t0);

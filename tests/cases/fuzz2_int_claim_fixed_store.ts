// Fuzz2 root cause 3 (7 repros): a value that is NaN or beyond ±2^63 reached a location inferred "integer" and stopped with an
// internal error. A local / parameter that is an integer only thanks to K1's cold path (charCodeAt out of range, Math.round/trunc/
// floor/ceil of any double, %, products) flowed into a fixed-storage location (field, captured variable, class field, module variable,
// return value, array element), and constant products beyond int64 counted as integers. Every sink x source pair, compared with Node.
type H = { a: number };
type HB = { b: string };
function pick(x: H | HB): string { return "a" in x ? "A" + x.a : "B" + x.b; }
function show(h: H): string { return "A" + h.a + "|" + (h.a + 1); }
class C { a: number; constructor(a: number) { this.a = a; } get b(): number { return this.a * 2; } }
let M = 0;
function bump(): number { M = M + 1; return M; }
function id(x: number): number { const y = x; return y; }
function sinks(tag: string, v: number): void {
  const out: string[] = [tag, pick({ a: v }), show({ a: v })];
  const c = new C(v);
  out.push(String(c.a), String(c.b), String(c.a | 0));
  let t = v;
  const g = (d: number): number => { t = t + d; return t; };
  out.push(String(g(1)), String(t));
  const r = id(v);
  out.push(String(r), String(r + 1));
  const xs: number[] = [1, 2];
  xs.push(v);
  xs[0] = v;
  out.push(xs.join(","), String(xs[2] + 1));
  M = v;
  out.push(String(bump()), String(M));
  console.log(out.join(" "));
}
function run(K: number): void {
  sinks("charCodeAt", "ab".charCodeAt(K + 9));
  sinks("codePointAt", ("ab".codePointAt(K + 9) ?? -1) * 1);
  sinks("round(NaN)", Math.round(parseFloat("x" + K)));
  sinks("floor(1e300)", Math.floor(1e300 * (K + 1)));
  sinks("trunc(-1.5e19)", Math.trunc(-1.5e19 * (K + 1)));
  sinks("ceil(-0.5)", Math.ceil(0.5 - (K + 1)));
  sinks("x%0", (K + 5) % (K - K));
  sinks("-4%2", (-4 - K) % 2);
  sinks("big*big", (K + 4294967296) * (K + 9007199254740991));
  sinks("0*-1", (K - K) * -1);
  sinks("parseInt", parseInt("1e400" + K));
  sinks("pow", (K + 2) ** 1000);
  sinks("shift*2^64", ((K + 1) << 31) * 4294967296 * 4294967296);
  sinks("-(0)", -(K - K));
  sinks("indexOf", [1, 2].indexOf(K + 1));
  // the reduced repros
  const v1: number = Math.trunc(123456789012345680000);
  console.log(pick({ a: v1 }));
  const v2: number = 4294967296 * -9007199254740991;
  let total = v2;
  const mul = (d: number): number => { total *= d; return total; };
  console.log(mul(v2));
  const v3: number = "".charCodeAt(0);
  console.log(pick({ a: v3 }), pick({ a: "0".charCodeAt(-1) }));
  const v4: number = Math.floor(1e300);
  console.log(pick({ a: Math.trunc(v4) }));
  const v5: number = "NaN".charCodeAt(3);
  const shapes: { k: string; w: number; h: number }[] = [{ k: "r", w: 2, h: v5 }, { k: "c", w: 1e-7 - v5, h: 13 * v5 }];
  console.log(JSON.stringify(shapes), pick({ a: v5 & v5 }));
}
run([0][0]);

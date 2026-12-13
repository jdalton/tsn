export {};
// string concatenation of several operands: order of the conversions, what throws where, long and wide parts
const log: string[] = [];
const ob = (n: string, v: any) => ({ [Symbol.toPrimitive](h: string) { log.push(n + ":" + h); return v; } });
function f(a: any, b: any, c: any, d: any) { return "<" + a + "|" + b + "|" + c + d + ">"; }
function g(a: any, b: any, c: any, d: any) { return `<${a}|${b}|${c}${d}>`; }
function h(a: any, b: any, c: any, d: any) { return a + b + "-" + c + d; }
function r(a: any, b: any, c: any, d: any) { return a + ("[" + b + (c + "]" + d)); }
const vals: any[] = ["x", "", 1, -0, 1.5, NaN, 1e21, -7, 10n, true, null, undefined, "hé", "中文", [1, [2, 3]], {}, "y".repeat(300)];
for (let i = 0; i < vals.length; i++) {
  const a = vals[i], b = vals[(i + 3) % vals.length], c = vals[(i + 5) % vals.length], d = vals[(i + 11) % vals.length];
  for (const k of [f, g, h, r]) {
    try { const s = k(a, b, c, d); console.log(s.length, s.slice(0, 60), s.slice(-20)); } catch (e: any) { console.log(e.name, e.message); }
  }
}
const step = (n: string, x: any) => { log.push("eval " + n); return x; };
console.log("a" + step("1", ob("1", 1)) + step("2", ob("2", "two")) + step("3", ob("3", 3)));
console.log(`${step("1", ob("1", 1))}${step("2", ob("2", "two"))} ${step("3", ob("3", null))}`);
console.log(step("1", ob("1", 1)) + step("2", ob("2", 2)) + "s" + step("3", ob("3", undefined)));
console.log(log.join(", "));
log.length = 0;
for (const k of [f, g, h, r]) {
  try { k(ob("a", 1), Symbol("q"), ob("c", 3), 4); } catch (e: any) { console.log(e.name, e.message, log.join(", ")); }
  log.length = 0;
  try { k(ob("a", 1), { toString() { throw new Error("no"); }, valueOf() { log.push("valueOf"); return this; } }, ob("c", 3), 4); } catch (e: any) { console.log(e.name, e.message, log.join(", ")); }
  log.length = 0;
}
// the intermediate result is caught, or used twice
function t(a: any, b: any) {
  let s = "start ";
  try { s = s + a + " "; s = s + b + " "; } catch (e: any) { s += "caught " + e.message; }
  return s + "|" + s;
}
console.log(t(1, 2), t({ toString() { throw new Error("A"); } }, 2), t(1, { toString() { throw new Error("B"); } }));
// loops: an accumulator, a prefix made before the loop
let acc = "", pre = "p" + acc + "q";
for (let i = 0; i < 40; i++) acc = acc + "<" + i + ">" + pre;
console.log(acc.length, acc.slice(0, 30), acc.slice(-12));
let w = "";
for (let i = 0; i < 12; i++) { w += "Ā" + i + "|"; w = `${w}${i % 2 ? "odd" : "even"};`; }
console.log(w);
function pick(c: boolean, n: number) { return "n=" + (c ? "yes " + n : "no") + ", " + (n > 3 && "big") + "."; }
console.log(pick(true, 4), pick(false, 1));
function* gen(a: any): any { const x = "g " + (yield a) + " " + (yield a + "!") + "."; return x; }
const it = gen(5); console.log(it.next(), it.next("one"), it.next("two"));
console.log("" + 1, `${2}`, "" + null, `${undefined}`, "" + ["a"], `` + 5 + `` + 6, typeof acc + 1 + 2);
console.log("a" + 1 + 2 + 3.25 + -4 + 5 + 6 + 7 + 8 + 9 + 1e300 + "b" + "c" + "d" + "e" + "f" + "g" + "h" + "i" + "j" + "k" + "l" + "m" + "n" + "o" + "p" + "q" + pre + acc.length);
for (const s of ["", "a", "Z", "hello", "Hello World", "@[`{AZaz", "ABCDEFGHIJKLMNOPQRSTUVWXYZ012345", "abcdefgÉ", "İßΣ", "x".repeat(9) + "Q"]) console.log(s.toLowerCase(), s.toUpperCase(), s.toLowerCase() === s);
// BigInt constants are not strings
function bg(x: any, y: any) { const p: any = x * y; return [p + 1n, x + 1n + 2n, "a" + x + 1n + 2n, `${x}${1n}` + 2n]; }
console.log(bg(3n, 4n), bg(1n, 2n).join());

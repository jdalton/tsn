// results of the global conversion functions and of the directly called own methods of Number / Array / String / Date:
// numbers, booleans and strings that later arithmetic and comparisons use without a kind check
function digits(s: string): number {
  let t = 0;
  for (let i = 0; i < s.length; i++) {
    const d = parseInt(s[i], 16);
    if (!isNaN(d)) t = (t * 16 + d) % 1000003;
  }
  return t;
}
function fl(xs: any[]): number {
  let t = 0;
  for (const x of xs) {
    const f = parseFloat(x);
    if (isFinite(f)) t += f * 2; else t -= 1;
    if (Number.isInteger(f)) t += 0.25;
    if (Number.isNaN(f)) t += 1000;
    if (Number.isFinite(x)) t += 0.5;
  }
  return t;
}
function codes(n: number): string {
  let s = "";
  for (let i = 0; i < n; i++) s += String.fromCharCode(65 + (i % 26), 97 + (i % 26));
  return s + s.length;
}
let order = "";
const o = { toString() { order += "s"; return "12px"; }, valueOf() { order += "v"; return 7; } };
console.log(digits("ff0g9z"), digits(""), fl(["1.5", 2, "x", null, undefined, "1e400", o, " 3 "]), order);
console.log(parseInt(o as any), parseFloat(o as any), isNaN(o as any), isFinite(o as any), order);
console.log(codes(5), String.fromCharCode(o as any, "66" as any, 0x10041), order);
console.log(Array.isArray([]) ? 1 : 2, Array.isArray("a") ? 1 : 2, typeof Date.now(), Date.now() > 1e12);
console.log(parseInt("0x1f"), parseInt("101", 2), parseInt("z", 36), parseInt(""), parseFloat(".5e1"), isNaN("a" as any), isFinite("12" as any));
let threw = "";
try { parseInt(Symbol() as any); } catch (e) { threw += (e as Error).constructor.name; }
try { isNaN(1n as any); } catch (e) { threw += (e as Error).constructor.name; }
console.log(threw);

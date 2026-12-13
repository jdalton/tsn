// StringToNumber: the short-decimal fast path of rt/tsn2.h tsn2_strtonum against the general path (strtod), bit for bit
// Node's: Number(s), +s, s * 1, s - 0, comparisons and Math functions of strings.
const buf = new Float64Array(1);
const bits = new BigUint64Array(buf.buffer);
function hex(x: number): string {
  if (x !== x) return "nan";
  buf[0] = x;
  return bits[0].toString(16).padStart(16, "0");
}
const fixed: string[] = [
  "0", "-0", "+0", "0.0", "-0.0", ".5", "5.", "-.5", "+.5", ".", "-", "+", "", " ", "  12  ", "\t1.5\n", "1 2", "1..2", "1.2.3", "--1", "+-1", "1e3", "1E3", "1e", "0x10", "0b11", "0o17",
  "Infinity", "-Infinity", "infinity", "NaN", "123456789012345", "1234567890123456", "999999999999999", "0.999999999999999", "9007199254740993", "0.1", "0.2", "0.3", "0.7",
  "1.005", "2.675", "0.000000000000001", "0.0000000000000001", "000000000000001", "00000000000000001", "100000000000000", "1000000000000000", "4.35", "255", "0.75", "-12.5", "360",
  "1.7976931348623157e308", "5e-324", "1_000", "１２", "12px", "0.30000000000000004", "123456.789012345", "12345678.9012345", "99999999999999.9", "9.99999999999999", "0.00000000000001",
];
for (const s of fixed) console.log(JSON.stringify(s), hex(Number(s)), hex(+s), hex((s as any) * 1), hex((s as any) - 0));
let seed = 12345;
function rnd(n: number): number {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return seed % n;
}
let h = 0;
function mix(s: string) {
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
}
let shown = 0;
for (let i = 0; i < 20000; i++) {
  const ni = rnd(9), nf = rnd(9);
  let s = rnd(4) === 0 ? "-" : "";
  for (let k = 0; k < ni; k++) s += String(rnd(10));
  if (nf > 0 || rnd(5) === 0) {
    s += ".";
    for (let k = 0; k < nf; k++) s += String(rnd(10));
  }
  if (rnd(50) === 0) s = " " + s + " ";
  const v = Number(s);
  mix(hex(v));
  if (v !== parseFloat(s) && s.trim() !== "" && s.trim() !== "-" && s.trim() !== "." && s.trim() !== "-." && shown++ < 5) console.log("differs from parseFloat", JSON.stringify(s), v, parseFloat(s));
}
console.log("random", h);
// used as numbers without Number()
function area(w: any, hgt: any): number { return w * hgt; }
function lt(a: any, b: any): boolean { return a < b; }
console.log(area("2.5", "4"), area("0.1", 3), lt("10", 9), lt("10", "9"), lt("1.5", 1.6), Math.floor("7.9" as any), Math.round("-2.5" as any), Math.max("3" as any, "10.5" as any));
const m = /rgb\((\d+), *(\d+), *(\d+(?:\.\d+)?)\)/.exec("rgb(255, 128, 0.25)")!;
console.log(Number(m[1]) + Number(m[2]) + Number(m[3]), hex(Number(m[3])));

// (x / c) | 0 and friends for an integer x and a constant integer c: the integer division, towards zero;
// Math.floor / ceil / trunc / round on both sides of zero, at the halves and around 2^31
function carry(a: number, b: number): number { const l = (a >>> 0) + (b >>> 0); return ((l / 2 ** 32) | 0) * 10 + ((l / 4294967296) >>> 0); }
function divs(n: number): string {
  let s = "";
  for (let i = -n; i <= n; i++) {
    const x = i * 7919;
    s += ((x / 2) | 0) + "," + ((x / 3) | 0) + "," + ((x / 10) >>> 0) + "," + ((x / -7) | 0) + "," + ((x / 1) & 255) + "," + ((x / -1) | 0) + "," + (~~(x / 5)) + ";";
  }
  return s;
}
function big(): string {
  let s = "";
  let x = 1;
  for (let i = 0; i < 52; i++) {
    x = x * 2 + (i & 1);
    s += ((x / 3) | 0) + "," + ((-x / 3) | 0) + "," + ((x / 65536) | 0) + "," + ((x / 4294967296) | 0) + "," + ((-x / 2147483648) >>> 0) + "," + ((x / 9007199254740992) | 0) + "," + ((x / 1000003) ^ i) + ";";
  }
  return s;
}
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
console.log(carry(0xffffffff, 1), carry(0xffffffff, 0xffffffff), carry(1, 2), carry(-1, -1), carry(0x80000000, 0x80000000));
const d = divs(40);
console.log(d.length, hash(d), d.slice(0, 120));
const b = big();
console.log(b.length, hash(b), b.slice(-160));
function mid(lo: number, hi: number): number { let n = 0; while (lo < hi) { const m = ((lo + hi) / 2) | 0; if (m * m < 1e9) lo = m + 1; else hi = m; n++; } return lo * 100 + n; }
console.log(mid(0, 1 << 20), mid(-5, 100000), (7 / 2) | 0, (-7 / 2) | 0, (-1 / 2) | 0, (0 / -3) | 0, Object.is((0 / -3) | 0, 0));
function rnd(xs: number[]): string {
  let s = "";
  for (const x of xs) s += Math.floor(x) + " " + Math.ceil(x) + " " + Math.trunc(x) + " " + Math.round(x) + " " + Object.is(Math.round(x), -0) + Object.is(Math.ceil(x), -0) + Object.is(Math.trunc(x), -0) + Object.is(Math.floor(x), -0) + "|";
  return s;
}
console.log(rnd([0, -0, 0.5, -0.5, 0.49999999999999994, -0.49999999999999994, 1.5, -1.5, 2.5, -2.5, -2.6, 2.4, -0.2, 0.2, 1, -1]));
console.log(rnd([2147483647.5, -2147483647.5, 2147483648, -2147483648, 2147483648.5, -2147483648.5, 4294967295.5, 4503599627370495.5, -4503599627370495.5, 9007199254740991, 1e300, -1e300, Infinity, -Infinity, NaN]));
let t = 0;
for (let i = -2000; i < 2000; i++) { const x = i / 8; t += Math.round(x) * 3 + Math.floor(x) * 5 + Math.ceil(x) * 7 + Math.trunc(x) * 11; }
console.log(t, Math.round("2.5" as any), Math.floor(null as any), Math.ceil(undefined as any), Math.trunc("-0.9" as any), Math.round(-0.4) === 0);

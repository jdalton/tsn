export {};
// Bit operations, sums and loop variables on values nothing is known about: kept as integers in a loop's fast copy
function pick(x: any): any { return [x][0]; }
const rot = (x: any, n: any): any => (x << n) | (x >>> (32 - n));

// SHA-like: the variables rotate, sums feed `| 0`
function mix(st: any, w: any, k: any, n: number): any[] {
  let { a, b, c, d } = st;
  for (let i = 0; i < n; i++) {
    const t = (d + (rot(a, 5) ^ rot(b, 11)) + ((a & b) ^ (~a & c)) + k[i & 3] + w[i & 7]) | 0;
    d = c; c = b; b = a; a = (a + t) | 0;
  }
  return [a, b, c, d];
}
const w = new Uint32Array(8).map((_, i) => (i * 0x9e3779b9) >>> 0);
const states: any[] = [
  { a: 1, b: 2, c: 3, d: 4 },
  { a: 0x67452301 | 0, b: 0xefcdab89, c: -1, d: 4294967295 },
  { a: 0.5, b: -0, c: NaN, d: Infinity },
  { a: 2 ** 51, b: -(2 ** 51), c: 2 ** 53, d: 2 ** 60 },
  { a: "7", b: null, c: undefined, d: true },
  { a: -0, b: -0, c: -0, d: -0 },
  { a: { valueOf() { return 9; } }, b: "x", c: 1e300, d: -1e-300 },
];
const ks: any[] = [[1, 2, 3, 4], [0xd76aa478, 0xe8c7b756, 0x242070db, 0xc1bdceee], [0.25, 1.75, -0, 1e17], w, new Float64Array([1.5, 2.5, NaN, -0]), new Int8Array([-1, 2, -3, 4]), [1, , 3, "4"]];
for (const s of states) for (const k of ks) for (const n of [0, 1, 3, 40]) console.log(mix(s, w, k, n).map((x) => (Object.is(x, -0) ? "-0" : String(x))).join(" "));
for (const k of ks) console.log(mix(states[1], k, k, 40).join(" "));
try { mix({ a: 1n, b: 2, c: 3, d: 4 }, w, ks[0], 5); } catch (e: any) { console.log(e.name, e.message); }
try { mix({ a: 1, b: 2, c: Symbol("q"), d: 4 }, w, ks[0], 5); } catch (e: any) { console.log(e.name, e.message); }

// MD5-like: a variable that grows (no `| 0`), literals made in the loop
function grow(st: any, w: any, n: number, step: any): any[] {
  let { a, b, c, d } = st;
  for (let i = 0; i < n; i++) {
    let f: any, s: any;
    if (i % 3 === 0) { f = (b & c) | (~b & d); s = [7, 12, 17, 22]; }
    else if (i % 3 === 1) { f = b ^ c ^ d; s = [5, 9, 14, 20]; }
    else { f = c ^ (b | ~d); s = [6, 10, 15, 21]; }
    f = f + a + w[i & 7] + step;
    a = d; d = c; c = b;
    b = b + rot(f, s[i % 4]);
  }
  return [a, b, c, d];
}
for (const s of states.slice(0, 4)) for (const step of [0, 1, 2 ** 45, 2 ** 52, 0.5, -0]) console.log(grow(s, w, 64, step).map(String).join(" "));

// the variable is seen after the loop, in a closure, at a throw
function seen(x: any, n: number, log: (v: any) => void): any {
  let h: any = x;
  try {
    for (let i = 0; i < n; i++) {
      h = (h ^ (i * 3)) + (h << 1);
      if (i === 5) log(h);
      if (i === 9) pick(null).boom;
    }
  } catch (e: any) { log("caught " + h); }
  return h;
}
for (const x of [1, 0.5, -0, 2 ** 40, "5", 2 ** 52 + 1]) { const l: any[] = []; console.log(String(seen(x, 12, (v) => l.push(v))), l.join(",")); }

// a sum that leaves the exact integers
function sum(x: any, n: number): any {
  let s = x, r = 0;
  for (let i = 0; i < n; i++) { s = s + (s & 1023) + 2 ** 50 * pick(1); r ^= s; }
  return [s, r].join(" ");
}
for (const x of [0, 1, 2 ** 50, 2 ** 51 - 1, 0.5]) console.log(sum(x, 5), sum(x, 40));

// one object literal made by a function, taken apart at the call
const add = (ah: any, al: any, bh: any, bl: any) => { const l = (al >>> 0) + (bl >>> 0); return { h: (ah + bh + ((l / 2 ** 32) | 0)) | 0, l: l | 0 }; };
function pairs(n: number): string {
  let h: any = 0x6a09e667, l: any = 0xf3bcc908;
  for (let i = 0; i < n; i++) ({ h, l } = add(h, l, l, (h ^ i) | 0));
  return h + " " + l;
}
console.log(pairs(0), pairs(1), pairs(200));

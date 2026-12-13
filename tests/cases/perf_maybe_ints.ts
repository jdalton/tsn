// Integer variables that may hold undefined (src/codegen/maybeint.rs): in let x = ta[i], when out of bounds, x is faithfully undefined,
// stored as int64 with INT64_MIN representing undefined. The result of every use must match Node.

// 1. fflate dflt's match-finding chain: head's length cannot be proven, pimod may be undefined; imod != pimod compares faithfully
function chain(dat: Uint8Array, head: Uint16Array, prev: Uint16Array): number {
  let acc = 0;
  for (let i = 0; i < dat.length; i++) {
    const hv = (dat[i] * 31) & 1023; // head has only 600 entries: some are out of bounds
    let imod = i & 32767, pimod = head[hv];
    prev[imod] = pimod; // undefined stored into Uint16Array is 0
    head[hv] = imod;
    let ch = 5;
    while (--ch && imod != pimod) {
      // When arithmetic uses undefined, tsn stops (as before, see index.rs): first judge faithfully
      if (pimod === undefined) { acc ^= 1; break; }
      acc = (acc + (imod - pimod)) | 0;
      imod = pimod, pimod = prev[imod];
    }
  }
  return acc;
}
const dat = new Uint8Array(3000);
let x = 5;
for (let i = 0; i < dat.length; i++) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  dat[i] = (x >>> 16) & 255;
}
console.log("chain", chain(dat, new Uint16Array(600), new Uint16Array(32768)));

// 2. Various "faithfully handle undefined" uses
function uses(t: Int32Array, i: number, j: number): string {
  let a = t[i & 15], b = t[j & 15]; // The index is an integer: a and b are stored as integers (out of bounds is INT64_MIN)
  const out: string[] = [];
  out.push(String(a == b), String(a === b), String(a != b), String(a !== b));
  out.push(String(a === undefined), String(b == null));
  out.push(String(a ?? -1), String(b || 7), String(!a), String(!b));
  out.push("s" + a, `t${b}`);
  if (a) out.push("truthy-a");
  out.push(String(a === 3 ? "three" : "other"));
  let c = t[0 & i];
  c = a; // Copy: undefined is copied as-is too
  out.push(String(c), String(c == a));
  const f = new Float64Array(2);
  f[0] = a; // Stored into Float64Array: undefined is NaN (recognizable only as a standalone statement, see undefsink.rs)
  f[1] = b;
  const u = new Uint8Array(2);
  u[0] = a; // Stored into Uint8Array: 0
  u[1] = b;
  out.push(String(f[0]), String(f[1]), String(u[0]), String(u[1]));
  out.push(opt(a), opt(b));
  return out.join(",");
}
function opt(v?: number): string {
  return v === undefined ? "U" : "n" + v;
}
const t = new Int32Array([0, 3, -5, 2147483647, -2147483648]);
console.log(uses(t, 1, 1));
console.log(uses(t, 1, 9));
console.log(uses(t, 9, 1));
console.log(uses(t, 9, 10));
console.log(uses(t, 0, 4));
console.log(uses(t, 3, 4));

// 3. Uses that definitely have a value (arithmetic, index): when the value is in bounds, same as Node
function sum(t: Uint32Array, idx: number[]): number {
  let s = 0;
  for (const i of idx) {
    let v = t[i];
    if (v === undefined) continue;
    s += v * 2;
    let w = t[v & 3];
    if (w !== undefined) s += w;
  }
  return s;
}
console.log("sum", sum(new Uint32Array([4294967295, 1, 2, 3]), [0, 1, 7, 2, 3, 99]));

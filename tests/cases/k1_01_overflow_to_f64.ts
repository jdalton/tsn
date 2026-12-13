// K1 (docs/perf-model-impl.md, src/codegen/k1.rs): when the value written into an int64 position-style local variable exceeds +/-2^50,
// it doesn't stop: it switches to the F64 version of the same function and keeps running, with results matching Node (beyond 2^53 it is computed as double too).
const d = new Uint8Array(1024);
let x = 7;
for (let i = 0; i < d.length; i++) {
  x = (x * 1103515245 + 12345) & 0x7fffffff;
  d[i] = (x >>> 16) & 255;
}

// 1. The expression statement itself is this write: after going out of bounds, continue running after this statement
function walk(seed: number, n: number): string {
  let pos = seed | 0;
  let s = 0;
  const tag = "w";
  for (let i = 0; i < n; i++) {
    s = (s + d[pos & 1023]) | 0;
    pos += d[i & 1023] * 1000000000000;
    s = (s ^ (pos & 0xffff)) | 0;
  }
  return tag + " " + s + " " + pos;
}
console.log(walk(3, 3));
console.log(walk(5, 100));
console.log(walk(7, 3000));

// 2. The for-loop step goes out of bounds: the F64 version redoes this step from the end of the loop body
function stride(step: number, lim: number): string {
  let acc = 0;
  let cnt = 0;
  for (let p = 0; p < lim; p += (step & 0xffff) * 1000000000) {
    acc = (acc + d[p & 1023] + (p % 7)) | 0;
    cnt++;
  }
  return "s " + acc + " " + cnt;
}
console.log(stride(3, 3e10));
console.log(stride(60000, 2 ** 51));
console.log(stride(65535, 2 ** 54));

// 3. A declaration's initial value goes out of bounds
function init(a: number): string {
  let q = d[a & 1023];
  let r = q * 10000000000000;
  const h = r & 255;
  r++;
  return "i " + q + " " + r + " " + h + " " + d[r & 1023];
}
console.log(init(3));
console.log(init(1000));

// 4. A declaration's initial value is already out of bounds (this variable's range can't be proven, so it is checked after the write)
function decl(n: number): string {
  const tag = "c";
  let c = d[n & 1023] * 10000000000000;
  for (let i = 0; i < n; i++) {
    c += d[i & 1023];
    if ((c & 7) === 3) c -= 5;
  }
  return tag + " " + c + " " + (c & 255);
}
console.log(decl(1));
console.log(decl(1000));

// 5. A comma item, a write in a subscript (no other side effects before the write: the F64 version redoes this statement), a declaration in the middle of a declaration list
function mixed(n: number, mul: number): string {
  const out = new Float64Array(64);
  let a = 0, b = d[n & 1023] * 10000000000000, c = 1;
  let k = 0;
  for (let i = 0; i < n; i++) {
    a = (a + d[i & 1023]) | 0, b += d[(i * 7) & 1023] * (mul & 0xffff), c = (c * 3 + (b & 15)) & 0xffff;
    out[k++ & 63] = b & 1023;
    if ((a & 3) === 1) k += d[a & 1023] * 100000000000;
  }
  let sum = 0;
  for (let i = 0; i < 64; i++) sum += out[i];
  return "m " + a + " " + b + " " + c + " " + k + " " + sum;
}
console.log(mixed(10, 3));
console.log(mixed(500, 65535));
console.log(mixed(2000, 40000));

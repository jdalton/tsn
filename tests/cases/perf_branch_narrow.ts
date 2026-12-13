// Integer range narrowing by branch (codegen/inarrow.rs)
const W = new Uint32Array(16);
for (let i = 0; i < 16; i++) W[i] = (i * 2654435761) >>> 0;
let acc = 0;
for (let i = 0; i < 64; i++) {
  let g;
  if (i < 16) g = i;
  else if (!(i >= 32)) g = (5 * i + 1) % 16;
  else g = i - 32 < 16 ? i - 32 : i - 48;
  acc = (acc + W[g] + g) | 0;
}
console.log(acc);
// The variable is modified inside the branch: the condition's bound cannot be used
let t = 0;
for (let i = 0; i < 40; i++) {
  let j = i;
  if (j < 16) {
    j += 20;
    t += W[j] === undefined ? 1000 : W[j] % 7;
  }
}
console.log(t);
// Variables captured by a closure: not narrowed
let k = 3;
const bump = () => { k += 30; };
let u = 0;
if (k < 16) {
  bump();
  u = W[k] === undefined ? -1 : W[k];
}
console.log(u, k);
// || and &&, ===, unreachable branches
let s = 0;
for (let i = 0; i < 30; i++) {
  if (i > 18 || i < 3) continue;
  s += W[i - 3] + (i === 17 ? W[i - 2] : 0);
  if (i >= 5 && i <= 7) s += W[i * 2];
  if (i < 0) s += W[i + 100];
}
console.log(s);
// Loop-condition narrowing: for conditions, while conditions, the v + k < e pattern
const D = new Uint8Array(64);
for (let i = 0; i < 64; i++) D[i] = (i * 37) & 255;
let m = 0;
for (let i = 0; i + 2 < D.length; ++i) m = (m + D[i + 2] - D[i]) | 0;
let dif = 1, steps = 0;
while (dif <= 40 && steps < 100) {
  steps++;
  dif += D[dif] & 7;
}
console.log(m, dif, steps);
// The body writes before the read, or writes inside an inner loop that encloses the read: the condition's bound cannot be used
let q = 0, z = 0;
while (q < 10) {
  q += 30;
  z += q;
}
let r2 = 0, out2 = 0;
while (r2 < 5) {
  for (let k = 0; k < 2; k++) {
    out2 += r2;
    r2 += 7;
  }
}
console.log(q, z, r2, out2);

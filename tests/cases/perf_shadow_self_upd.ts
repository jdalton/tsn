// Integer shadow: several forms where the right-hand side reads itself; the shadow must stay consistent with the variable itself (the index uses the shadow).
// x = x - 1 / x = 1 + x (old shadow plus a constant), x = (x * k) % n (try as integer first), x = x * 3 + 1 crossing 2^53 falls back to double.
const st: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
let sp = 0;
for (let r = 0; r < 5; r++) {
  st[sp] = r;
  sp = sp + 1;
  st[sp] = r * 2;
  sp = 1 + sp;
  sp = sp - 1;
  st[sp - 1] = st[sp - 1] + st[sp];
}
console.log(sp, st.join(","));

const a: number[] = [];
for (let i = 0; i < 97; i++) a.push(i);
let idx = 5;
let acc = 0;
for (let i = 0; i < 1000; i++) {
  idx = (idx * 48271) % a.length;
  acc += a[idx];
  a[idx] = (a[idx] + 1) % 97;
}
console.log(idx, acc);

let y = 1;
const ys: number[] = [10, 20, 30];
let hits = 0;
while (y < 1e17) {
  y = y * 3 + 1;
  if (ys[y % 3] === 20) hits++;
}
console.log(y, hits);

let z = 0.5;
const zs: number[] = [1, 2, 3];
let got = "";
for (let k = 0; k < 3; k++) {
  z = z + 1;
  got += String(zs[z]) + ";";
  z = z - 0.5;
  got += String(zs[z]) + ";";
}
console.log(got);

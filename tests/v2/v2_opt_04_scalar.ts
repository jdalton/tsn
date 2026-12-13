export {};
// scalar replacement: object literals used only for their own fields become locals
function dist(n: number): number {
  let total = 0;
  for (let i = 0; i < n; i++) {
    const v = { x: i, y: i * 2, z: 0 };
    v.z = v.x + v.y;
    total += v.z;
  }
  return total;
}
console.log(dist(100));
function acc(xs: number[]): string {
  const st = { min: 1 / 0, max: -1 / 0, n: 0, last: "none" };
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    if (x < st.min) st.min = x;
    if (x > st.max) st.max = x;
    st.n++;
    st.last = "v" + x;
  }
  return st.min + " " + st.max + " " + st.n + " " + st.last;
}
console.log(acc([3, -1, 7, 2]), acc([]));
// escapes: printed, returned, stored — not replaced, same output
function keep(): any {
  const o = { a: 1, b: 2 };
  o.a = 5;
  console.log(o);
  const holder = { inner: { q: 1 } };
  holder.inner.q = 2;
  return holder;
}
console.log(keep());
// a literal reassigned in a loop: each iteration a fresh object
let last = 0;
for (let i = 0; i < 3; i++) {
  const c = { v: i };
  c.v = c.v * 10;
  last = c.v;
}
console.log(last);

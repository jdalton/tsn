// s = s.concat(...) is an append: it used to copy the whole string each time (quadratic, tens of GB for this loop).
let s = "";
for (let i = 0; i < 100000; i++) s = s.concat("q", String(i % 10), "-");
console.log(s.length, s.slice(0, 12), s.slice(-12));

// Several arguments, appended in order; older values stay intact.
let t = "abcdefghijklmnop";
const before = t;
t = t.concat(String(1.5), `${true}`, "x", String(-0), "" + NaN);
const mid = t;
t = t.concat();
t = (t).concat("!");
const other = mid.concat("?");
console.log(before, mid, t, other);

function build(n: number): string {
  let r = "r:";
  for (let i = 0; i < n; i++) r = r.concat(i % 2 === 0 ? "é" : "e", `${i}`);
  return r;
}
const b = build(20000);
console.log(b.length, b.slice(0, 10), b.slice(-10));

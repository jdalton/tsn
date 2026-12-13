// Many arrays with recorded holes (the side table is hashed, with deletions and rehashing): each stays exact.
const keep: Array<Array<unknown>> = [];
let sum = 0;
for (let r = 0; r < 3000; r++) {
  const a: Array<unknown> = new Array(4);
  a[0] = r;
  if (r % 3 === 0) {
    a[1] = 1; a[2] = 2; a[3] = 3;
    a.forEach((x) => { sum += x as number; }); // dense now: its record is dropped
  } else {
    keep.push(a);
  }
}
console.log(sum, keep.length);
let holes = 0;
for (const a of keep) holes += 4 - Object.keys(a).length;
console.log(holes, Object.keys(keep[keep.length - 1]).join("|"));
const last = keep[7];
last[1] = "x"; last[2] = "y"; last[3] = "z";
console.log(last.map((v) => String(v)).join(","));

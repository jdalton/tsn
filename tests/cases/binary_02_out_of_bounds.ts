// Out-of-bounds reads are undefined and out-of-bounds writes are ignored; negative, fractional, and NaN indices all count as out of bounds.
const u = new Uint8Array([10, 20, 30]);
console.log(u[3], u[-1], u[1.5], u[NaN], u[Infinity], u[100]);
u[3] = 1;
u[-1] = 2;
u[1.5] = 3;
u[NaN] = 4;
u[1e9] = 5;
console.log(u.length, u.join(","));
console.log(u[3] === undefined, u[0] === undefined, u[-1] !== undefined);
console.log(u[7] ?? -1, u[1] ?? -1, u[2] || 99, u[9] || 99);
const idx = 5;
// An out-of-bounds value used in arithmetic: undefined becomes NaN.
console.log(u[idx] + 1, u[idx] * 2, u[idx] - u[0], u[idx] | 0, u[idx] >> 1, -u[idx], u[idx] > 0, u[idx] < 0, u[idx] >= u[idx]);
if (u[idx]) console.log("truthy");
else console.log("falsy");
console.log(u[idx] ? "yes" : "no", !u[idx], !u[0]);
console.log(`value=${u[idx]} and ${u[1]}`);
let acc = 0;
acc += u[idx];
console.log(acc);
// Storing what an out-of-bounds read returns into another array: 0 in an integer array, NaN in a float array.
const out = new Uint8Array(2);
out[0] = u[idx];
out[1] = u[1];
const fl = new Float64Array(1);
fl[0] = u[idx];
console.log(out.join(","), fl[0]);
// -0 is a valid index.
console.log(u[-0], u[0.0]);
// Out-of-bounds increment and compound assignment: nothing changes.
u[10]++;
u[10] += 5;
console.log(u.join(","));
function show(x: number | undefined): string {
  return x === undefined ? "none" : "some " + x;
}
console.log(show(u[idx]), show(u[1]), show(u[-1]));
let count = 0;
for (let i = 0; u[i] !== undefined; i++) count++;
console.log(count);

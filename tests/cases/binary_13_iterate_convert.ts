// for-of, spread, Array.from, Uint8Array.from, and conversion to/from ordinary arrays.
const a = new Uint8Array([10, 20, 30]);
let sum = 0;
for (const b of a) sum += b;
console.log(sum);
let text = "";
for (const b of a.subarray(1)) text += b + ";";
console.log(text);
// Modifying the array inside the loop: later reads see the change.
for (const b of a) {
  if (b === 10) a[2] = 99;
  text += b + ",";
}
console.log(text);
const plain = [...a];
plain.push(7);
console.log(plain.length, plain.join(","), a.length, Array.isArray(plain), Array.isArray(a));
const from = Array.from(a);
console.log(from.length, from.join(","), from.map((x) => x + 1).join(","));
const back = new Uint8Array(plain);
console.log(back.join(","), back.length);
console.log(Uint8Array.from([1, 2, 300]).join(","), Uint8Array.from(plain).length, Uint8Array.from(a).join(","));
console.log(Uint8Array.from([1, 2, 3], (x) => x * 100).join(","), Float32Array.from([1, 2], (x, i) => x / 4 + i).join(","));
console.log(Int16Array.from(new Uint8Array([255, 1])).join(","), Uint8Array.from(new Set([5, 6, 5])).join(","));
console.log(new Uint8Array(new Set([1, 2, 3])).length);
// Nested loops, break, continue.
const grid = new Uint8Array([1, 2, 3, 4, 5, 6]);
let found = -1;
outer: for (const x of grid) {
  if (x % 2 === 1) continue;
  for (const y of grid) {
    if (x * y === 24) {
      found = x * 10 + y;
      break outer;
    }
  }
}
console.log(found);
const f = new Float64Array([0.5, 0.25]);
for (const x of f) console.log(x);
console.log([...f].length, Array.from(new Int8Array([-1, -2])).join(","));
const empty = new Uint8Array(0);
for (const x of empty) console.log("never", x);
console.log([...empty].length, Array.from(empty).length);

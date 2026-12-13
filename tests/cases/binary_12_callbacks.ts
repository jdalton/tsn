// Methods with callbacks: forEach / map / filter / reduce / some / every / find / findIndex.
const a = new Uint8Array([3, 8, 15, 22, 200]);
let seen = "";
a.forEach((v, i) => {
  seen += i + ":" + v + " ";
});
console.log(seen);
const doubled = a.map((x) => x * 2);
console.log(doubled.join(","), doubled instanceof Uint8Array, doubled.length, a.join(","));
const even = a.filter((x) => x % 2 === 0);
console.log(even.join(","), even instanceof Uint8Array, even.length, a.filter(() => false).length);
console.log(a.reduce((sum, x) => sum + x, 0), a.reduce((sum, x) => sum + x), a.reduce((m, x) => (x > m ? x : m), -1));
console.log(a.reduce((s, x) => s + x.toString(16).padStart(2, "0"), ""));
console.log(a.some((x) => x > 100), a.some((x) => x > 250), a.every((x) => x > 2), a.every((x) => x < 100));
console.log(a.find((x) => x > 10), a.find((x) => x > 250), a.findIndex((x) => x > 10), a.findIndex((x) => x > 250));
console.log(a.findLast((x) => x < 20), a.findLastIndex((x) => x < 20), a.findLast((x) => x > 250), a.findLastIndex((x) => x > 250));
// The callback's third argument is the array itself.
a.forEach((v, i, arr) => {
  if (i + 1 < arr.length) arr[i + 1] = (arr[i + 1] + v) & 0xff;
});
console.log(a.join(","));
// map's result is converted by element kind.
const f = new Float32Array([0.5, 1.5, 2.5]);
console.log(f.map((x) => x * x).join(","), new Int8Array([100, -100]).map((x) => x * 2).join(","));
console.log(new Uint16Array([1, 2, 3]).filter((x) => x !== 2).join(","), new Float64Array([1.5, 2.5]).reduce((p, c) => p * c, 1));
// Empty array.
const empty = new Uint8Array(0);
console.log(empty.map((x) => x + 1).length, empty.reduce((s, x) => s + x, 5), empty.some((x) => x > 0), empty.every((x) => x > 0), empty.find((x) => x > 0));
try {
  empty.reduce((s, x) => s + x);
} catch (e) {
  console.log(e instanceof TypeError, (e as Error).message);
}
// A named function as the callback.
function isPrintable(b: number): boolean {
  return b >= 0x20 && b < 0x7f;
}
const text = new Uint8Array([72, 105, 0, 10, 33]);
console.log(text.filter(isPrintable).join(","), text.every(isPrintable), text.findIndex((b) => !isPrintable(b)));
// Callback throws: propagated outward.
try {
  a.forEach((v) => {
    if (v > 100) throw new Error("too big: " + v);
  });
} catch (e) {
  console.log((e as Error).message);
}

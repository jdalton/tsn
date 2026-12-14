export {};

// Subtracting +0 from -0 preserves its sign through both % and floor.
// The second store can miss after the first has succeeded.
function signed(origin: number, length: number) {
  const values = new Uint32Array([1, 2, 3, 4, 5, 6, 7, 8]);
  const output = new Int32Array(8);
  const tags = new Uint8ClampedArray(length);
  const shifts = [0, -1, -3, 1];
  for (let k = 0; k < 4; k++) {
    const offset = origin - shifts[k];
    if (!values[offset]) continue;
    const result = values[origin] + values[offset];
    if (result < 1) continue;
    output[offset] = result;
    tags[offset] = origin;
    const col = offset % 3;
    const row = Math.floor(offset / 3);
    console.log("sign", 1 / origin, 1 / offset, 1 / col, 1 / row, output[offset], tags[offset]);
  }
}
for (const n of [-0, 0, 1, 3, 7, -1, 0.5, NaN, Infinity, -Infinity, 4294967295, 2 ** 51 - 1, 2 ** 51]) {
  Reflect.apply(signed, undefined, [n, 8]);
}
Reflect.apply(signed, undefined, [1, 1]);

// The inner loop exits to an outer header. Both operands must reflect
// the parallel copies, even if an old value had a checked integer shadow.
function replace(first: number, again: boolean) {
  const data = new Uint32Array([11, 22, 33, 44]);
  const dst = new Uint32Array(5);
  let k = first, x = data[0], count = 0;
  outer: do {
    dst[k] = x;
    const rem = k % 3;
    const row = Math.floor(k / 3);
    console.log("rebind", dst.join(), x, 1 / k, 1 / rem, 1 / row);
    if (++count === 2) return;
    const next = data[1];
    for (let i = 0; i < 2; i++) {
      if (data[i] > x) return;
      if (again) {
        k = k + 3;
        x = next;
        continue outer;
      }
    }
    return;
  } while (true);
}
replace(-0, true);
replace(0, true);
replace(1, true);
replace(2, false);

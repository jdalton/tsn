export {};

// A negative fraction truncates to -0. A match at index zero must return +0.
const bytes = new Uint8Array([7, 9, 7]);
for (const from of [-0.5, -0, 0, 0.5, NaN, -1.5, -3, -4, Infinity, -Infinity]) {
  const first = bytes.indexOf(7, from);
  const last = bytes.lastIndexOf(7, from);
  console.log(from, first, 1 / first, last, 1 / last);
}

// Also observe the value returned through a generic call before any coercion.
const data = new Float64Array([7]);
const forward = Float64Array.prototype.indexOf;
const reverse = Float64Array.prototype.lastIndexOf;
console.log(Object.is(forward.call(data, 7, -0.5), 0), Object.is(reverse.call(data, 7, -0), 0));

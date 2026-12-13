// An out-of-bounds read of a typed array appearing in a template string or string concatenation: undefined concatenates as "undefined" (it cannot be read as an integer; stop on out-of-bounds).
// Previously, when the subscript was a constant and the array was a parameter, the template took the integer-to-string fast path and the out-of-bounds read stopped (docs/bugs.md).
function f(u: Uint8Array): string {
  const idx = 5;
  return `value=${u[idx]} and ${u[1]}`;
}
function g(u: Int16Array, i: number): string {
  const k = i | 0;
  let s = "s:";
  s += u[k];
  return s + "/" + u[k + 1] + "/" + (u[0] + 1);
}
console.log(f(new Uint8Array(3)));
console.log(g(new Int16Array([5, -7, 9]), 1), g(new Int16Array([5, -7, 9]), 2), g(new Int16Array([5, -7, 9]), 7));

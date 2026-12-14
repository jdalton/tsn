// A bitwise use can truncate x, but Math.abs still needs the fractional quotient.
function fractions(t: Uint32Array, n: number) {
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < n; i++) {
    const x = t[i] / 2;
    a += Math.abs(x);
    b += Math.clz32(x);
    c += Math.imul(x, 3);
  }
  return [a, b, c].join();
}
console.log(fractions(new Uint32Array([7, 0x80000001, 0xfffffffe, 0]), 4));

// Math.clz32 (lib/js/math.ts, implemented by halving): each bit position, negative numbers, fractions, NaN, and numbers beyond 32 bits, compared one by one against Node.
const xs: number[] = [0, 1, 2, 3, 0xff, 0x100, 0xffff, 0x10000, 0xffffff, 0x1000000, 0xfffffff, 0x10000000, 0x3fffffff, 0x40000000,
  0x7fffffff, 0x80000000, 0xffffffff, 0x100000000, 0x100000001, -1, -2, -0x80000000, 1.5, 0.99, -0.5, NaN, Infinity, -Infinity, 2 ** 53, 1e20, -1e-300];
console.log(xs.map(x => Math.clz32(x)).join(","));
let acc = 0;
for (let i = 0; i < 32; i++) acc = acc * 3 + Math.clz32(1 << i) + Math.clz32((1 << i) - 1) + Math.clz32(-(1 << i));
console.log(acc);

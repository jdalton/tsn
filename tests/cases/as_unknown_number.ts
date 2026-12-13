// boolean / Date asserted to number (as unknown as number) and immediately used in arithmetic: per ToNumber (fflate's wblk, gzs, gzh).
const f = (a: number, b: number) => 1 + (a < b as unknown as number);
console.log(f(1, 2), f(2, 1));
const d = new Uint8Array([1, 2, 0, 3, 0, 9]);
let st = 0;
for (let zs = 2; zs > 0; zs -= !d[st++] as unknown as number);
console.log(st);
const c = 230;
const eb = ((c > 127) as unknown as number) + ((c > 223) as unknown as number) + ((c > 239) as unknown as number);
console.log(eb, -(c > 1 as unknown as number));
const mt: number | string = 1700000000123;
console.log(Math.floor((new Date(mt || Date.now()) as unknown as number) / 1000));

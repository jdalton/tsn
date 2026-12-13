// predictions next to BigInt: Number-or-BigInt operations, ++/-- on proven integers, values that may be either
function step(x: any, y: any) {
  return x * y - y;
}
console.log(step(3, 4), step(3n, 4n));
function count(n: number) {
  let s = 0;
  for (let i = 0; i < n; i++) s++;
  let d = n;
  while (d > 0) d--;
  return s + d;
}
console.log(count(1000));
const big = { v: 10n, n: 10 };
big.v++;
big.n++;
console.log(big.v, big.n, -big.v, ~big.n);
let acc: any = 1n;
for (let i = 0; i < 5; i++) acc = acc * 3n + 1n;
console.log(acc, typeof acc);
// (an object whose valueOf returns a BigInt, `w * 2n`, throws in v2 with or without predictions: not this lane's)

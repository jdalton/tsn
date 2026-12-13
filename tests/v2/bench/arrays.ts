export {};
// array elements by integer index: sieve, sums, push
function sieve(n: number): number {
  const flags: boolean[] = [];
  for (let i = 0; i <= n; i++) flags.push(true);
  let count = 0;
  for (let i = 2; i <= n; i++) {
    if (flags[i]) {
      count++;
      for (let j = i * 2; j <= n; j += i) flags[j] = false;
    }
  }
  return count;
}
let c = 0;
for (let r = 0; r < 8; r++) c += sieve(1000000);
const xs: number[] = [];
for (let i = 0; i < 1000000; i++) xs.push((i * 7919) % 1000);
let s = 0;
for (let r = 0; r < 30; r++) {
  for (let i = 0; i < xs.length; i++) s += xs[i];
}
console.log("arrays", c, s);

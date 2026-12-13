export {};
// Math.min / max / floor / ceil / round / abs and global reads inside fast loops, whatever the solver knows (the program
// writes to unknown receivers with unknown keys): the method cache decides; a replaced Math.max midway is seen
const data = JSON.parse("[3, -1.5, 7, 2.5, -0, 9, 4, 0, 1]") as number[];
data[7] = NaN;
const u = new Float64Array(data);
const sink: any = JSON.parse("{}");
for (const k of Object.keys(JSON.parse('{"a":1,"b":2}'))) sink[k] = k; // a computed-key write to an unknown object
function scan(a: Float64Array, n: number) {
  let lo = Infinity, hi = -Infinity, s = 0;
  for (let i = 0; i < n; i++) {
    lo = Math.min(lo, a[i]);
    hi = Math.max(hi, a[i]);
    s += Math.floor(a[i]) + Math.ceil(a[i]) + Math.round(a[i]) + Math.abs(a[i]);
  }
  return [lo, hi, s];
}
console.log(scan(u, 4), scan(u, u.length));
const big = new Float64Array(10000);
for (let i = 0; i < big.length; i++) big[i] = Math.abs(((i * 7919) % 1000) - 500) / 3;
console.log(scan(big, big.length));
const old = Math.max;
let calls = 0;
(Math as any)[JSON.parse('"max"')] = (a: number, b: number) => (calls++, old(a, b) + 1);
console.log(scan(u, 4), calls);
(Math as any).max = old;
console.log(scan(big, 100), calls);

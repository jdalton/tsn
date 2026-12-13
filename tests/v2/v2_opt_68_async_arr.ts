export {};
// Arrays of numbers made in an async function / an async module body, read by functions that are not
const xs: number[] = [1, 2];
function dbl(x: number): number { return x * 2; }
function at(i: number): number { return dbl(xs[i]); }
console.log(at(0), at(1), at(5));
async function f(n: number): Promise<number> {
  const ys = [n, n + 1, 0.5];
  const sum = () => { let s = 0; for (let i = 0; i < ys.length; i++) s += ys[i]; return s; };
  await null;
  ys.push(n);
  return sum();
}
function* g(n: number): Generator<number> {
  const zs = [n, 2 * n];
  const get = (i: number) => zs[i] + 1;
  yield get(0);
  zs.push(1.5);
  yield get(2);
}
console.log(await f(3), [...g(4)].join(), at(1));

// predictions next to master's newer syntax: rest parameters, array holes, classes, instanceof / in, destructuring
function sum(first: number, ...rest: number[]): number {
  let s = first;
  for (let i = 0; i < rest.length; i++) s += rest[i];
  return s;
}
const f = sum;
console.log(f(1, 2, 3), f(4), sum(5, 6));

const a: number[] = [1, 2, 3];
a[6] = 7; // indices 3..5 are holes
let t = 0;
for (let i = 0; i < a.length; i++) {
  const x = a[i];
  console.log(i, x);
  if (x !== undefined) t += x;
}
console.log(t, a.length);

class P {
  x: number;
  constructor(x: number) {
    this.x = x;
  }
  twice() {
    return this.x * 2;
  }
}
const p = new P(21);
console.log(p.twice(), p instanceof P, "x" in p, "y" in p);

function mk(n: number) {
  return { n, m: n + 1 };
}
const o = mk(3);
console.log("n" in o, o.n + o.m);

const [q, r] = [5, 6];
const { n, m } = mk(q + r);
console.log(q + r, n, m);

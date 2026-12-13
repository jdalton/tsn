// Destructuring straight out of an array literal (codegen/scalardestr.rs): no temporary array, same order of evaluation as JS.

let log: string[] = [];
function t<T>(tag: string, v: T): T {
  log.push(tag);
  return v;
}

function gcd(a: number, b: number): number {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function fib(n: number): number {
  let a = 0, b = 1;
  for (let i = 0; i < n; i++, [a, b] = [b, a + b]) {}
  return a;
}

class P {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

function main() {
  const [x, y] = [3, 4];
  const [s, n, b] = ["s", 1.5, true];
  console.log(x + y, s, n, b);

  let a = 1, c = 2;
  [a, c] = [c, a];
  console.log(a, c);

  // positions are object fields and array elements: right side fully computed before any position is written
  const p = new P(1, 2);
  [p.x, p.y] = [p.y, p.x];
  const arr = [10, 20, 30];
  let i = 0;
  [arr[i], arr[i + 2]] = [arr[i + 2], arr[i]];
  console.log(p.x, p.y, arr.join(","));

  // evaluation order with side effects
  log = [];
  const [u, v, w] = [t("u", 1), t("v", 2), t("w", 3)];
  let q = 0, r = 0;
  [q, r] = [t("q", u + v), t("r", w)];
  console.log(log.join(""), q, r);

  // objects keep their identity
  const o1 = { k: 1 }, o2 = { k: 2 };
  let m1 = o1, m2 = o2;
  [m1, m2] = [m2, m1];
  console.log(m1 === o2, m2 === o1, m1.k, m2.k);

  // value used: the array path (the value is the right-hand array)
  let e = 0, f = 0;
  const all = ([e, f] = [7, 8]);
  console.log(all.length, e, f);

  // an element mentions a name the pattern binds (here an outer one it shadows): the array path
  const g1 = 5;
  {
    const [g2, g1x] = [g1 + 1, g1];
    console.log(g2, g1x);
  }

  // unequal lengths, defaults, holes: the array path
  const [h1, h2] = [1, 2, 3];
  const [k1 = 9, k2] = [undefined, 4];
  const [, l2] = [5, 6];
  console.log(h1, h2, k1, k2, l2);

  let acc = 0;
  for (let j = 0; j < 100000; j++) {
    const [lo, hi] = [j & 7, j >> 3];
    acc += lo * hi;
  }
  console.log(acc, gcd(1071, 462), fib(30));

  // an exception in an element: nothing bound / assigned after it
  let z1 = 0, z2 = 0;
  try {
    [z1, z2] = [5, (() => { throw new Error("boom"); })()];
  } catch (err) {
    console.log((err as Error).message, z1, z2);
  }
}
main();

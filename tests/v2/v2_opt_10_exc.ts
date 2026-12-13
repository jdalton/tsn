// predictions next to exceptions and generators: handler parameters get the values live at the throw, thrown / yielded
// values escape, generator bodies stay generic, integer loops with a throwing call inside a try
function risky(i: number): number {
  if (i === 7) throw new Error("seven");
  return i * 2;
}
let total = 0;
let last = -1;
for (let i = 0; i < 10; i++) {
  try {
    total += risky(i);
    last = i;
  } catch (e) {
    console.log("caught", (e as Error).message, "at", i, "last", last, "total", total);
  }
}
console.log(total, last);

const box = { n: 1, s: "a" };
try {
  box.n = 2;
  throw box;
} catch (e) {
  const b = e as { n: number; s: string };
  b.s = "changed";
  console.log(b.n, box.s);
}

function* gen(k: number) {
  let x = 0;
  for (let i = 0; i < k; i++) {
    x += i;
    const got: number = yield x;
    if (got) x += got;
  }
  return x;
}
const g = gen(4);
console.log(g.next().value, g.next(10).value, g.next().value, g.next(1).value, g.next().value);

function counter() {
  let c = 0;
  return { inc: () => ++c, get: () => c };
}
const ct = counter();
try {
  for (let i = 0; i < 5; i++) {
    ct.inc();
    if (ct.get() === 3) throw "stop";
  }
} catch (e) {
  console.log(e, ct.get());
}

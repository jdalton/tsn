// return Object.freeze(o): o is returned out, so it must not live in the function's own region (in check mode it was previously freed then read)
type Box = { xs: number[]; tag: string; get: () => number };
function mk(n: number): Box {
  const b: Box = { xs: [n, n + 1], tag: 't' + n, get: () => n * 2 };
  return Object.freeze(b);
}
const bs: Box[] = [];
for (let i = 0; i < 3; i++) bs.push(mk(i));
const junk: number[][] = [];
for (let i = 0; i < 1000; i++) junk.push([i, i, i]);
console.log(bs.map((b) => b.xs.join('+') + b.tag + b.get()).join(' '), junk.length);

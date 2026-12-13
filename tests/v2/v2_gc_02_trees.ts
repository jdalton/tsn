export {};
// Binary trees (the classic allocation benchmark, small sizes): deep recursion with every frame holding young objects.
type T = { l: T | null; r: T | null; v: number };
function make(d: number): T {
  if (d === 0) return { l: null, r: null, v: 1 };
  return { l: make(d - 1), r: make(d - 1), v: d };
}
function check(t: T | null): number {
  if (t === null) return 0;
  return t.v + check(t.l) - check(t.r) + 1;
}
const maxDepth = 10;
const longLived = make(maxDepth);
for (let d = 4; d <= maxDepth; d += 2) {
  const iters = 1 << (maxDepth - d + 4);
  let c = 0;
  for (let i = 0; i < iters; i++) c += check(make(d));
  console.log(iters + "\t trees of depth " + d + "\t check: " + c);
}
console.log("long lived tree of depth " + maxDepth + "\t check: " + check(longLived));
const kept = [make(3), make(2)];
const trees = [1, 2, 3, 4, 5, 6].map((d) => make(d)).filter((t) => t.v % 2 === 0);
console.log(trees.length, kept[1], trees.map((t) => check(t)).join(","));

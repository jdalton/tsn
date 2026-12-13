export {};
// a captured `var` of for-of / for-in is one binding for the whole loop
const fs: (() => unknown)[] = [];
for (var x of [1, 2, 3]) fs.push(() => x);
for (var k in { a: 1, b: 2 }) fs.push(() => k);
console.log(fs.map(f => f()), x!, k!);
function inner() {
  const gs: (() => number)[] = [];
  for (var [a, b] of [[1, 2], [3, 4]]) gs.push(() => a + b);
  return gs.map(g => g());
}
console.log(inner());

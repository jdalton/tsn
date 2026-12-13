// docs/REPORT-dcopy.md: the view instance of a function with closures, a nested function and a local class, called with a
// dynamic value and with a typed value.
function addAll(xs: number[], extra: number[]): number {
  const twice = (v: number) => v * 2;
  function push1(v: number) { xs.push(v); }
  class Acc { total = 0; add(v: number) { this.total += v; } }
  const acc = new Acc();
  extra.forEach((v) => push1(twice(v)));
  xs.forEach((v) => acc.add(v));
  return acc.total;
}
const box: any = JSON.parse('{"xs": [1, 2]}');
const typed: number[] = [10];
console.log(addAll(box.xs, [3]), JSON.stringify(box));
console.log(addAll(typed, [4, 5]), typed.join(","));
console.log(addAll(box.xs, [6]), JSON.stringify(box));

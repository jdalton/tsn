// Callback-taking array methods inlined behind the method comparison (IPred::ProtoG) in a program that replaces
// Array.prototype members: the comparison sends calls after the replacement to the new method.
// (run from a loop: guarded copies are made only in functions a loop runs, driver.rs cold_proto_g)
function main() {
  function twice(a: number[]): number[] {
    return a.map((x) => x * 2);
  }
  function evens(a: number[]): number[] {
    return a.filter((x) => x % 2 === 0);
  }
  function total(a: number[]): number {
    let t = 0;
    a.forEach((x) => (t += x));
    return t;
  }
  const xs = [1, 2, 3, 4];
  console.log(twice(xs).join(","), evens(xs).join(","), total(xs));
  const origMap = Array.prototype.map;
  const AP: any = Array.prototype;
  AP.map = function (this: number[], f: (x: number) => number) {
    return origMap.call(this, (x: number) => f(x) + 1000);
  };
  Object.defineProperty(Array.prototype, "forEach", { value: function () { return 7; }, writable: true, configurable: true });
  console.log(twice(xs).join(","), evens(xs).join(","), total(xs));
  AP.map = origMap;
  console.log(twice(xs).join(","));
  // a receiver whose prototype is swapped for one with its own filter
  const ys = [5, 6];
  Object.setPrototypeOf(ys, { filter: () => ["swapped"] });
  console.log(String(evens(ys as number[])));
}
for (let round = 0; round < 1; round++) main();

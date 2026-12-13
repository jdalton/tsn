// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
// Array.prototype.forEach redefined through Object.defineProperty on Object.getPrototypeOf([]).
export {};
const xs = [3, 4];
let sum = 0;
xs.forEach((x) => { sum += x; });
console.log(sum);
const proto = Object.getPrototypeOf(xs);
Object.defineProperty(proto, "forEach", {
  value: function (this: number[], cb: (v: any) => void) { for (let i = this.length - 1; i >= 0; i--) cb(String(this[i] * 10)); },
  writable: true, configurable: true, enumerable: false,
});
const seen: any[] = [];
xs.forEach((x) => { seen.push(x + "!"); });
console.log(seen.join(","), Object.keys(proto).length);

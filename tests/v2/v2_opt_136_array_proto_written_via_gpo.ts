// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this covers the inference)
// A program that reaches Array.prototype through Object.getPrototypeOf and replaces a method: the lib's array methods
// are no longer what arr.map calls (predict_lib.rs `may_write_array_proto` keeps the model off); the replaced method runs.
export {};
const out: string[] = [];
const AP: any = Object.getPrototypeOf([]);
const orig = AP.map;
AP.map = function (this: unknown[], f: (x: unknown, i: number) => unknown) {
  out.push('map of ' + this.length);
  return orig.call(this, f);
};
const r = [1, 2, 3].map((x) => x * 2);
out.push(r.join(','));
AP.map = orig;
out.push([4].map((x) => x + 1).join(','));
console.log(out.join('\n'));

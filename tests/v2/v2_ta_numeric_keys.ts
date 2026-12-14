export {};
// Numeric -0 first becomes the property key "0". The string "-0" is invalid.
const a: any = new Uint8Array([37, 3]);
a[-0] = 38;
console.log(a[-0], a["0"], a["-0"]);
let conversions = 0;
const rhs = { valueOf() { conversions++; return 99; } };
for (const k of ["-0", "-1", "1.5", "NaN", "Infinity", "-Infinity", "4294967295", "1e+21", "2"]) {
  a[k] = rhs;
  console.log(k, a[k], conversions, k in a, Object.hasOwn(a, k));
}
console.log(a.join(), Object.keys(a).join());
for (const k of ["01", "1.0", "1e0", "+0", " 0", "1e21", "NaN!", ""]) {
  a[k] = rhs;
  console.log(k, a[k] === rhs, conversions, k in a, Object.hasOwn(a, k));
}
const big: any = new BigInt64Array(1);
for (const array of [a, big]) {
  for (const x of [1, 1n, Symbol(), { valueOf() { throw new RangeError("value"); } }]) {
    try { array["-0"] = x; console.log("wrote", array["-0"]); }
    catch (e) { console.log((e as Error).name); }
  }
}
const dv: any = new DataView(new ArrayBuffer(8));
dv["-0"] = rhs;
console.log(dv["-0"] === rhs, conversions);
let gets = 0, sets = 0;
const proto = Object.create(Uint8Array.prototype);
Object.defineProperty(proto, "-0", { get() { gets++; return 7; }, set(_v: unknown) { sets++; } });
const target: any = Object.setPrototypeOf(new Uint8Array(1), proto);
console.log(target["-0"], "-0" in target);
target["-0"] = rhs;
console.log(target["-0"], gets, sets, conversions);

// On Node 24 a different receiver gets a shadowing property only for a
// valid index. An invalid index still converts the RHS on the view.
const child = Object.create(target);
child["-0"] = rhs;
console.log(child["-0"], "-0" in child, gets, sets, conversions);
console.log(Reflect.set(target, "1.5", rhs, child), conversions);
console.log(Reflect.get(target, "-0", child), new Proxy(target, {})["-0"]);
target[0] = 45;
console.log(child[0], Reflect.get(target, "0", child));
child[0] = rhs;
console.log(child[0] === rhs, target[0], conversions);

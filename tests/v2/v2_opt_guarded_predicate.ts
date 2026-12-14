// Alternate a captured predicate and a forwarding adapter at one loop call.
// The same code can carry different environments. Keys may force a generic
// lookup, allocate or throw before the second lookup runs.
export {};
type Predicate = (x: any, y: any) => boolean;
function pair(left: any[], right: any[], flip: boolean): Predicate {
  const match = (x: any, y: any) => left[x] === right[y];
  const flipped = (x: any, y: any) => match(y, x);
  return flip ? flipped : match;
}
function scan(test: Predicate, keys: any[]): string {
  let bits = "";
  for (let i = 1; i < keys.length; i++) {
    bits += test(keys[i - 1], keys[i]) ? "1" : "0";
  }
  return bits;
}
const a = ["a", "b", "c"];
const b = ["c", "a", "b"];
const keys = [0, "1", 2, -0, -1, 0.5, 3, NaN, Infinity];
const trace: string[] = [];
function key(name: string, fail: boolean) {
  return { toString() {
    trace.push(name);
    if (fail) throw new RangeError(name);
    return "1";
  } };
}
for (const flip of [false, true]) {
  const test = pair(a, b, flip);
  console.log(scan(test, keys), scan(pair(a, a, flip), keys), scan(test, []));
  try {
    scan(test, [key("x", true), key("y", false)]);
  } catch (e: any) {
    console.log(e.message, trace.join(","));
  }
  console.log(scan(test, [key("ok", false), 0]));
}

// A missing argument becomes undefined. An extra one must still be evaluated.
let side = 0;
function arity(test: any, n: number) {
  let bits = "";
  for (let i = 0; i < n; i++) {
    bits += test(i) ? "1" : "0";
    bits += test(i, n - i, ++side) ? "1" : "0";
  }
  return bits;
}
console.log(arity(pair(a, b, false), 4), arity(pair(a, b, true), 4), side);

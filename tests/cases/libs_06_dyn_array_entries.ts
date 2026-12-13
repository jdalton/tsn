// A value declared as unknown, narrowed via Array.isArray, then for (const [i, v] of value.entries()) / value.keys() (superstruct's array()):
// The narrowed variable still reads back as a dynamic value, so this iteration must behave like directly for-of'ing it as an "array whose elements are dynamic values".
function f1(value: unknown): number {
  let n = 0;
  if (Array.isArray(value)) {
    for (const [i, v] of value.entries()) n += i + (v as number);
  }
  return n;
}
function f2(flag: object | undefined, value: unknown): number {
  let n = 0;
  if (flag && Array.isArray(value)) {
    for (const [i, v] of value.entries()) n += i + (v as number);
  }
  return n;
}
const xs: unknown[] = [10, 20];
console.log(f1(xs), f2({}, xs), f2(undefined, xs));
function f3(value: unknown): string {
  const ks: number[] = [];
  if (Array.isArray(value)) {
    for (const k of value.keys()) ks.push(k);
  }
  return ks.join(",");
}
const ys: unknown[] = ["a", "b", "c"];
console.log(f3(ys), f3("abc") === "", f1(JSON.parse("[1,2,3]")), f1({ length: 2 }));

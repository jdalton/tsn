// tsn-node-flags: --experimental-transform-types
// `<T>x`: the angle-bracket type assertion (jsonc-parser's `<number>segment`, `<any[]>...`)
const x: unknown = 42;
console.log((<number>x) + 1);
const segs: (string | number)[] = ["a", 3, "b"];
let total = 0;
for (const s of segs) {
  if (typeof s === "number") total += <number>s;
}
const raw: any = JSON.parse('[1,"two",3]');
const arr = <any[]>raw;
console.log(total, arr.length, <string>arr[1]);
const maybe: string | undefined = segs.length > 2 ? "yes" : undefined;
console.log((<string>maybe).toUpperCase());

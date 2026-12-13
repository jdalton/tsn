// A typed array stored in a dynamic value is iterable: typeof x[Symbol.iterator] is 'function' (DataView, ArrayBuffer are not).
function show(x: unknown): string {
  const v = x as any;
  return typeof v[Symbol.iterator];
}
const xs: unknown[] = [new Uint8Array(2), new Float64Array(1), new DataView(new ArrayBuffer(2)), new ArrayBuffer(1), [1], 's', 3];
for (const x of xs) console.log(show(x));

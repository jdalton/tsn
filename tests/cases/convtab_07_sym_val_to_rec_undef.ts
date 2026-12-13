// A by-value struct whose symbol-keyed field is optional and holds no value: copying it into a Record<string, V> carries nothing (the
// guard of convert.rs val_to_rec passes), the string keys come through in order.
const tag: unique symbol = Symbol("tag");

function keysOf(r: Record<string, number>): string {
  return Object.entries(r).map(([k, v]) => k + "=" + v).join(",") + " " + Object.getOwnPropertySymbols(r).length;
}

const p: { x: number; y: number; [tag]?: number } = { x: 5, y: 6 };
console.log(keysOf(p));

// Typed arrays in Map, Set, arrays, and object fields.
const store = new Map<string, Uint8Array>();
store.set("a", new Uint8Array([1, 2, 3]));
store.set("b", new Uint8Array(2));
store.set("a", new Uint8Array([9]));
console.log(store.size, store.get("a")?.join(","), store.get("b")?.length, store.get("c")?.length, store.has("b"));
let total = 0;
for (const [name, bytes] of store) {
  total += bytes.length;
  console.log(name, bytes.join("."));
}
console.log(total);
const b = store.get("b");
if (b) {
  b[0] = 200;
  console.log(store.get("b")?.[0]);
}
// As Map keys and Set members: by identity.
const x = new Uint8Array([1]);
const y = new Uint8Array([1]);
const seen = new Set<Uint8Array>();
seen.add(x);
seen.add(x);
seen.add(y);
console.log(seen.size, seen.has(x), seen.has(new Uint8Array([1])));
const names = new Map<Uint8Array, string>();
names.set(x, "x");
names.set(y, "y");
console.log(names.get(x), names.get(y), names.get(new Uint8Array([1])), names.size);
// In an array.
const list: Uint8Array[] = [x, y, new Uint8Array([5, 6])];
console.log(list.length, list.indexOf(y), list.includes(x), list.map((v) => v.length).join(","), list.filter((v) => v.length > 1).length);
list.push(new Uint8Array(4));
list.sort((p, q) => q.length - p.length);
console.log(list.map((v) => v.length).join(","), list[0].length, list.slice(1, 3).length, list.reverse()[0].length);
const totalLen = list.reduce((s, v) => s + v.length, 0);
console.log(totalLen, list.some((v) => v.length === 0), list.every((v) => v.length > 0), list.find((v) => v.length === 2)?.join(","));
// In a dictionary.
const byName: Record<string, Float64Array> = {};
byName["pi"] = new Float64Array([3.14159]);
byName["e"] = new Float64Array([2.71828]);
console.log(Object.keys(byName).join(","), byName["pi"][0], byName["e"].length);
// An object's field.
interface Message {
  id: number;
  payload: Uint8Array;
  view: DataView;
}
const m: Message = { id: 1, payload: new Uint8Array([1, 2, 3, 4]), view: new DataView(new ArrayBuffer(4)) };
m.view.setUint32(0, 0x01020304);
m.payload = m.payload.subarray(2);
console.log(m.id, m.payload.join(","), m.view.getUint8(3), m.payload.byteOffset);
const copy: Message = { ...m, id: 2 };
console.log(copy.id, copy.payload === m.payload, copy.view === m.view);
// An array of arrays of various types.
const mixed: Int32Array[][] = [[new Int32Array([1])], [new Int32Array([2, 3]), new Int32Array(0)]];
console.log(mixed.length, mixed[1][0][1], mixed[1][1].length);

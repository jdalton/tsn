// A possibly-absent typed array: undefined / null, ?., ??, narrowing.
function alloc(n: number): Uint8Array | undefined {
  return n > 0 ? new Uint8Array(n) : undefined;
}
const some = alloc(3);
const none = alloc(0);
console.log(some === undefined, none === undefined, some?.length, none?.length, some?.byteLength, none?.buffer === undefined);
console.log(some?.[0], none?.[0], some?.[9], some?.subarray(1).length, none?.subarray(1).length, some?.join("-"), none?.join("-"));
const fallback = none ?? new Uint8Array([1]);
console.log(fallback.length, (some ?? fallback).length);
if (some) {
  some[0] = 5;
  console.log(some[0], some.length);
}
if (!none) console.log("none is empty");
function lookup(key: string): Uint8Array | null {
  return key === "hit" ? new Uint8Array([9, 8]) : null;
}
let cur = lookup("miss");
console.log(cur === null, cur?.length);
cur = lookup("hit");
console.log(cur === null, cur?.length, cur?.[1]);
if (cur !== null) console.log(cur.length, cur[1]);
interface Frame {
  header: Uint8Array;
  body?: Uint8Array;
  trailer: Uint8Array | null;
}
const frames: Frame[] = [
  { header: new Uint8Array([1]), body: new Uint8Array([2, 3]), trailer: null },
  { header: new Uint8Array([4]), trailer: new Uint8Array([5, 6, 7]) },
];
for (const f of frames) {
  console.log(f.header.length, f.body?.length ?? 0, f.trailer?.length ?? 0, f.body === undefined, f.trailer === null);
  const size = f.header.length + (f.body ? f.body.length : 0) + (f.trailer !== null ? f.trailer.length : 0);
  console.log(size);
}
function first(data?: Uint8Array): number {
  if (data === undefined || data.length === 0) return -1;
  return data[0];
}
console.log(first(), first(new Uint8Array(0)), first(new Uint8Array([42])));
function pick(flag: boolean): ArrayBuffer | undefined {
  return flag ? new ArrayBuffer(4) : undefined;
}
console.log(pick(true)?.byteLength, pick(false)?.byteLength, pick(true)?.slice(1).byteLength);
const dv: DataView | undefined = pick(true) ? new DataView(new ArrayBuffer(2)) : undefined;
console.log(dv?.byteLength, dv?.getUint8(0));
// A nullable array put into an array.
const slots: (Uint8Array | undefined)[] = [new Uint8Array(1), undefined, new Uint8Array(3)];
console.log(slots.map((s) => (s ? s.length : -1)).join(","), slots.filter((s) => s !== undefined).length);

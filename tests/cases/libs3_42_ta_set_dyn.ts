// fuse.js's FuseIndex: the generic grow copies the old columns into the new columns, with the source written as `from as any`
function grow<A extends Int32Array | Uint32Array | Uint8Array>(from: A, to: A): A {
  to.set(from as any);
  return to;
}
const a = grow(new Int32Array([1, -2, 3]), new Int32Array(5));
const b = grow(new Uint8Array([7, 8]), new Uint8Array(4));
console.log(a.join(), b.join());
const t = new Float64Array(4);
const src: any = [1.5, 2.5];
t.set(src, 1);
console.log(t.join());
const bad: any = [1, 2, 3];
try { new Uint8Array(2).set(bad); } catch (e) { console.log((e as Error).name, (e as Error).message); }

// `typeof fs.readFileSync` as a value (pi's photon.ts: `const originalReadFileSync: ReadFileSync = fs.readFileSync.bind(fs)`).
// Its parameters mention URL, Buffer and, through the generic overload's `buffer: T | ((size: number) => T)` with
// T extends NodeJS.ArrayBufferView, every typed array including Float16Array: the views are represented together as ArrayBufferView.
import * as fs from "node:fs";
type ReadFileSync = typeof fs.readFileSync;
const rd: ReadFileSync = fs.readFileSync;
const bound: ReadFileSync = fs.readFileSync.bind(fs);
console.log(typeof rd, typeof bound);
let view: NodeJS.ArrayBufferView = new Uint8Array(4);
console.log(view.byteLength, view instanceof Uint8Array);
view = new DataView(new ArrayBuffer(6));
console.log(view.byteLength, view instanceof DataView, view instanceof Uint8Array);
const tv: NodeJS.TypedArray = new BigInt64Array(3);
console.log(tv.byteLength, tv instanceof BigInt64Array);

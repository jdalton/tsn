const enc = new TextEncoder().encode("héllo");
const u = new Uint8Array(enc);
console.log(u.length, new TextDecoder().decode(u));
const xs: Uint8Array[] = [new Uint8Array(3), new Uint8Array(2)];
for (const x of xs) x.fill(7);
console.log(xs[0][2]);
type TA = Uint8Array | Uint16Array | Uint32Array;
function clean(...arrays: TA[]): void { for (let i = 0; i < arrays.length; i++) arrays[i].fill(0); }
const a = new Uint32Array([1, 2]), b = new Uint8Array([3]);
clean(a, b);
console.log(a[0], b[0]);
const r = crypto.getRandomValues(new Uint8Array(16));
console.log(r.length);
const id = crypto.randomUUID();
console.log(id.length, id[14], /^[0-9a-f-]+$/.test(id));
const g = globalThis.crypto;
console.log(g.getRandomValues(new Uint32Array(4)).length);

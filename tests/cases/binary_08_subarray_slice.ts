// subarray shares memory; slice copies.
const base = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
const sub = base.subarray(2, 6);
const cut = base.slice(2, 6);
sub[0] = 200;
cut[1] = 100;
console.log(base.join(","), sub.join(","), cut.join(","));
console.log(sub.byteOffset, sub.length, cut.byteOffset, cut.length, sub.buffer === base.buffer, cut.buffer === base.buffer);

// Various start/end forms: negative, omitted, out of range, fractional, start after end.
console.log(base.subarray().length, base.subarray(7).join(","), base.subarray(-3).join(","), base.subarray(-3, -1).join(","));
console.log(base.subarray(5, 100).join(","), base.subarray(-100, 2).join(","), base.subarray(6, 2).length, base.subarray(1.9, 3.9).join(","));
console.log(base.slice().length, base.slice(7).join(","), base.slice(-3).join(","), base.slice(-3, -1).join(","));
console.log(base.slice(5, 100).join(","), base.slice(-100, 2).join(","), base.slice(6, 2).length, base.slice(1.9, 3.9).join(","), base.slice(NaN, 2).join(","));

// subarray of a subarray: offsets accumulate.
const inner = sub.subarray(1, 3);
inner[1] = 77;
console.log(inner.byteOffset, inner.join(","), base[4]);

// Other element widths: offsets are in bytes.
const w = new Uint32Array([10, 20, 30, 40]);
const ws = w.subarray(1, 3);
console.log(ws.byteOffset, ws.length, ws.byteLength, ws.join(","));
ws[0] = 99;
console.log(w.join(","), w.slice(1, 3).join(","));

// Splitting a long buffer into fixed-length chunks.
function chunks(data: Uint8Array, size: number): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let i = 0; i < data.length; i += size) out.push(data.subarray(i, i + size));
  return out;
}
const parts = chunks(base, 4);
console.log(parts.length, parts.map((p) => p.length).join(","), parts[2].join(","));
parts[1].fill(0);
console.log(base.join(","));

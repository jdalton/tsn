// Fixed-length records: use DataView to pack a batch of structs into one buffer, then read, sort, and search them.
interface Particle {
  id: number;
  x: number;
  y: number;
  mass: number;
  alive: boolean;
}
const RECORD = 4 + 8 + 8 + 4 + 1;
function pack(items: Particle[]): ArrayBuffer {
  const buf = new ArrayBuffer(items.length * RECORD);
  const dv = new DataView(buf);
  items.forEach((p, i) => {
    const o = i * RECORD;
    dv.setUint32(o, p.id, true);
    dv.setFloat64(o + 4, p.x, true);
    dv.setFloat64(o + 12, p.y, true);
    dv.setFloat32(o + 20, p.mass, true);
    dv.setUint8(o + 24, p.alive ? 1 : 0);
  });
  return buf;
}
function unpack(buf: ArrayBuffer): Particle[] {
  const dv = new DataView(buf);
  const out: Particle[] = [];
  for (let o = 0; o + RECORD <= buf.byteLength; o += RECORD) {
    out.push({ id: dv.getUint32(o, true), x: dv.getFloat64(o + 4, true), y: dv.getFloat64(o + 12, true), mass: dv.getFloat32(o + 20, true), alive: dv.getUint8(o + 24) !== 0 });
  }
  return out;
}
const items: Particle[] = [
  { id: 7, x: 1.5, y: -2.25, mass: 0.1, alive: true },
  { id: 4000000000, x: 1e100, y: 1e-100, mass: 3.5, alive: false },
  { id: 0, x: 0, y: -0, mass: 16777217, alive: true },
];
const buf = pack(items);
console.log(buf.byteLength, new Uint8Array(buf, 0, 8).join(","));
const back = unpack(buf);
for (const p of back) console.log(p.id, p.x, p.y, p.mass, p.alive);
console.log(back[0].mass === 0.1, back[0].mass === Math.fround(0.1), back.length);
// Modify a field directly in the buffer.
const dv = new DataView(buf);
dv.setFloat64(RECORD + 4, 42, true);
dv.setUint8(RECORD + 24, 1);
console.log(unpack(buf)[1].x, unpack(buf)[1].alive);
// Read only the id column.
function ids(b: ArrayBuffer): number[] {
  const v = new DataView(b);
  const out: number[] = [];
  for (let o = 0; o < b.byteLength; o += RECORD) out.push(v.getUint32(o, true));
  return out;
}
console.log(ids(buf).join(","), ids(buf.slice(RECORD)).join(","), ids(new ArrayBuffer(0)).length);
// A truncated buffer: drop the last half record.
console.log(unpack(buf.slice(0, RECORD * 2 + 10)).length);
// Columnar storage: one typed array per field.
const xs = new Float64Array(items.map((p) => p.x));
const masses = new Float32Array(items.map((p) => p.mass));
const flags = new Uint8Array(items.map((p) => (p.alive ? 1 : 0)));
console.log(xs.join(","), masses.join(","), flags.join(","), flags.reduce((s, f) => s + f, 0));

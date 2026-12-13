// A class wrapping a byte buffer: sequential writes, sequential reads, auto-growing.
class ByteWriter {
  private buf: Uint8Array;
  private view: DataView;
  private pos = 0;
  constructor(initial = 8) {
    this.buf = new Uint8Array(initial);
    this.view = new DataView(this.buf.buffer);
  }
  private ensure(extra: number): void {
    if (this.pos + extra <= this.buf.length) return;
    let cap = this.buf.length * 2;
    while (cap < this.pos + extra) cap *= 2;
    const next = new Uint8Array(cap);
    next.set(this.buf);
    this.buf = next;
    this.view = new DataView(next.buffer);
  }
  u8(v: number): ByteWriter {
    this.ensure(1);
    this.buf[this.pos++] = v;
    return this;
  }
  u16(v: number): ByteWriter {
    this.ensure(2);
    this.view.setUint16(this.pos, v);
    this.pos += 2;
    return this;
  }
  u32(v: number): ByteWriter {
    this.ensure(4);
    this.view.setUint32(this.pos, v);
    this.pos += 4;
    return this;
  }
  f64(v: number): ByteWriter {
    this.ensure(8);
    this.view.setFloat64(this.pos, v);
    this.pos += 8;
    return this;
  }
  bytes(b: Uint8Array): ByteWriter {
    this.ensure(b.length);
    this.buf.set(b, this.pos);
    this.pos += b.length;
    return this;
  }
  str(s: string): ByteWriter {
    const b = new TextEncoder().encode(s);
    return this.u16(b.length).bytes(b);
  }
  finish(): Uint8Array {
    return this.buf.slice(0, this.pos);
  }
  get capacity(): number {
    return this.buf.length;
  }
}
class ByteReader {
  private data: Uint8Array;
  private view: DataView;
  private pos = 0;
  constructor(data: Uint8Array) {
    this.data = data;
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  }
  u8(): number {
    return this.view.getUint8(this.pos++);
  }
  u16(): number {
    const v = this.view.getUint16(this.pos);
    this.pos += 2;
    return v;
  }
  u32(): number {
    const v = this.view.getUint32(this.pos);
    this.pos += 4;
    return v;
  }
  f64(): number {
    const v = this.view.getFloat64(this.pos);
    this.pos += 8;
    return v;
  }
  str(): string {
    const n = this.u16();
    const s = new TextDecoder().decode(this.data.subarray(this.pos, this.pos + n));
    this.pos += n;
    return s;
  }
  get remaining(): number {
    return this.data.length - this.pos;
  }
}
const w = new ByteWriter(4);
w.u8(7).u16(0xbeef).u32(123456789).f64(-0.5).str("héllo").str("").u8(255);
const out = w.finish();
console.log(out.length, w.capacity, out.subarray(0, 7).join(","));
const r = new ByteReader(out);
console.log(r.u8(), r.u16().toString(16), r.u32(), r.f64(), r.str(), r.str() === "", r.u8(), r.remaining);
try {
  r.u8();
} catch (e) {
  console.log(e instanceof RangeError, (e as Error).message);
}
// The reader gets an offset view.
const framed = new Uint8Array(out.length + 5);
framed.set(out, 5);
const r2 = new ByteReader(framed.subarray(5));
console.log(r2.u8(), r2.u16().toString(16), r2.u32(), r2.remaining);
const big = new ByteWriter(1);
for (let i = 0; i < 1000; i++) big.u16(i);
const res = big.finish();
console.log(res.length, big.capacity, res[1998], res[1999], new DataView(res.buffer).getUint16(1000));

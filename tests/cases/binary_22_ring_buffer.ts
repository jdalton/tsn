// Ring buffer: a fixed-length byte queue; when full, writing overwrites the oldest.
class RingBuffer {
  private data: Uint8Array;
  private head = 0;
  private count = 0;
  constructor(capacity: number) {
    this.data = new Uint8Array(capacity);
  }
  get length(): number {
    return this.count;
  }
  get capacity(): number {
    return this.data.length;
  }
  push(b: number): void {
    const cap = this.data.length;
    this.data[(this.head + this.count) % cap] = b;
    if (this.count < cap) this.count++;
    else this.head = (this.head + 1) % cap;
  }
  write(bytes: Uint8Array): void {
    for (const b of bytes) this.push(b);
  }
  shift(): number | undefined {
    if (this.count === 0) return undefined;
    const b = this.data[this.head];
    this.head = (this.head + 1) % this.data.length;
    this.count--;
    return b;
  }
  peek(i: number): number | undefined {
    if (i < 0 || i >= this.count) return undefined;
    return this.data[(this.head + i) % this.data.length];
  }
  toArray(): Uint8Array {
    const out = new Uint8Array(this.count);
    for (let i = 0; i < this.count; i++) out[i] = this.data[(this.head + i) % this.data.length];
    return out;
  }
}
const rb = new RingBuffer(5);
console.log(rb.length, rb.capacity, rb.shift(), rb.peek(0));
rb.write(new Uint8Array([1, 2, 3]));
console.log(rb.length, rb.toArray().join(","), rb.peek(0), rb.peek(2), rb.peek(3));
rb.write(new Uint8Array([4, 5, 6, 7]));
console.log(rb.length, rb.toArray().join(","));
console.log(rb.shift(), rb.shift(), rb.length, rb.toArray().join(","));
rb.push(300);
rb.push(8);
rb.push(9);
console.log(rb.toArray().join(","), rb.length);
let drained = "";
let next = rb.shift();
while (next !== undefined) {
  drained += next + " ";
  next = rb.shift();
}
console.log(drained, rb.length, rb.shift());
// Sliding-window sum.
function windowSums(input: Uint8Array, size: number): number[] {
  const win = new RingBuffer(size);
  const out: number[] = [];
  for (const b of input) {
    win.push(b);
    if (win.length === size) out.push(win.toArray().reduce((s, x) => s + x, 0));
  }
  return out;
}
console.log(windowSums(new Uint8Array([1, 2, 3, 4, 5, 6]), 3).join(","));

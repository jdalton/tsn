// Bitmap: store a run of booleans in a Uint8Array, set, clear, flip, count; sieve primes.
class Bitmap {
  bits: Uint8Array;
  size: number;
  constructor(size: number) {
    this.size = size;
    this.bits = new Uint8Array((size + 7) >> 3);
  }
  set(i: number): void {
    this.bits[i >> 3] |= 1 << (i & 7);
  }
  clear(i: number): void {
    this.bits[i >> 3] &= ~(1 << (i & 7));
  }
  toggle(i: number): void {
    this.bits[i >> 3] ^= 1 << (i & 7);
  }
  get(i: number): boolean {
    return (this.bits[i >> 3] & (1 << (i & 7))) !== 0;
  }
  count(): number {
    let n = 0;
    for (let b of this.bits) {
      while (b) {
        n += b & 1;
        b >>= 1;
      }
    }
    return n;
  }
  toString(): string {
    let s = "";
    for (let i = 0; i < this.size; i++) s += this.get(i) ? "1" : "0";
    return s;
  }
}
const bm = new Bitmap(20);
bm.set(0);
bm.set(3);
bm.set(7);
bm.set(8);
bm.set(19);
console.log(bm.toString(), bm.count(), bm.bits.join(","), bm.bits.length);
bm.clear(3);
bm.toggle(4);
bm.toggle(0);
console.log(bm.toString(), bm.count(), bm.get(4), bm.get(3), bm.get(19));
// Two bitmaps bitwise AND, OR.
function combine(a: Bitmap, b: Bitmap, and: boolean): Bitmap {
  const out = new Bitmap(a.size);
  for (let i = 0; i < out.bits.length; i++) out.bits[i] = and ? a.bits[i] & b.bits[i] : a.bits[i] | b.bits[i];
  return out;
}
const other = new Bitmap(20);
for (let i = 0; i < 20; i += 2) other.set(i);
console.log(combine(bm, other, true).toString(), combine(bm, other, false).toString());
// Sieve of Eratosthenes.
function primes(limit: number): number[] {
  const composite = new Bitmap(limit + 1);
  const out: number[] = [];
  for (let i = 2; i <= limit; i++) {
    if (composite.get(i)) continue;
    out.push(i);
    for (let j = i * i; j <= limit; j += i) composite.set(j);
  }
  return out;
}
const p = primes(100);
console.log(p.length, p.join(" "));
console.log(primes(10000).length);
// After negation, the extra high bits must be wrapped away.
const one = new Uint8Array(1);
one[0] = ~0x0f;
console.log(one[0], ~one[0], one[0] >> 4, one[0] << 4);

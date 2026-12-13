// A closure capturing a typed array; typed arrays inside generic functions.
function makeCounter(size: number): { hit: (i: number) => void; snapshot: () => string; total: () => number } {
  const counts = new Uint16Array(size);
  return {
    hit: (i: number) => {
      counts[i % size]++;
    },
    snapshot: () => counts.join(","),
    total: () => counts.reduce((s, c) => s + c, 0),
  };
}
const c = makeCounter(4);
for (let i = 0; i < 10; i++) c.hit(i * 3);
console.log(c.snapshot(), c.total());
// Reassign an outer array variable inside a closure
let current = new Uint8Array([1, 2, 3]);
const grow = (): void => {
  const next = new Uint8Array(current.length * 2);
  next.set(current);
  current = next;
};
grow();
grow();
console.log(current.length, current.join(""));
// A function that returns a closure: each closure has its own buffer
function accumulator(): (b: number) => number {
  const buf = new Uint8Array(4);
  let n = 0;
  return (b: number) => {
    buf[n++ % 4] = b;
    return buf.reduce((s, x) => s + x, 0);
  };
}
const acc1 = accumulator();
const acc2 = accumulator();
console.log(acc1(10), acc1(20), acc2(1), acc1(30), acc1(40), acc1(50), acc2(2));
// Generics
function firstOr<T>(items: T[], fallback: T): T {
  return items.length > 0 ? items[0] : fallback;
}
function pair<A, B>(a: A, b: B): [A, B] {
  return [a, b];
}
const pick = firstOr([new Uint8Array([7, 8])], new Uint8Array(0));
const none = firstOr<Float32Array>([], new Float32Array([1.5]));
console.log(pick.join(","), none.join(","));
function lengthOf<T extends { length: number }>(x: T): number {
  return x.length;
}
console.log(lengthOf(new Uint8Array(5)), lengthOf([1, 2]), lengthOf("abc"));
class Box<T> {
  value: T;
  constructor(value: T) {
    this.value = value;
  }
  swap(next: T): T {
    const old = this.value;
    this.value = next;
    return old;
  }
}
const box = new Box(new Uint8Array([1]));
const old = box.swap(new Uint8Array([2, 3]));
console.log(old.join(","), box.value.join(","));
// The callback receives byte chunks
function eachChunk(data: Uint8Array, size: number, fn: (chunk: Uint8Array, index: number) => void): void {
  for (let i = 0, k = 0; i < data.length; i += size, k++) fn(data.subarray(i, i + size), k);
}
const sums: number[] = [];
eachChunk(new Uint8Array([1, 2, 3, 4, 5, 6, 7]), 3, (chunk, index) => {
  sums.push(chunk.reduce((s, x) => s + x, 0) * (index + 1));
});
console.log(sums.join(","));
// Immediately invoked functions, arrays in conditional expressions
const chosen = sums.length > 2 ? new Int8Array([-1]) : new Int8Array([1]);
console.log(chosen[0], ((n: number) => new Uint8Array(n).fill(n).join(""))(3));

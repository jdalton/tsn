// Building typed arrays from various sources, and after construction the array and the source do not affect each other
const src = [1, 2, 3];
const a = new Uint8Array(src);
src[0] = 99;
a[1] = 77;
console.log(src.join(","), a.join(","));
const b = new Uint8Array(a);
a[2] = 55;
console.log(a.join(","), b.join(","), a.buffer === b.buffer);
// Ones built from a buffer are shared
const c = new Uint8Array(a.buffer);
a[0] = 11;
console.log(c[0], c.buffer === a.buffer);
// from: array, Set, typed array, with a mapping function
const set = new Set<number>([300, 1, 300, 2]);
console.log(Uint8Array.from(set).join(","), Uint16Array.from(set).join(","), new Int16Array(set).join(","));
console.log(Uint8Array.from([1.9, -1, 256]).join(","), Float32Array.from([1, 2, 3]).join(","), Float64Array.from(new Uint8Array([4, 5])).join(","));
console.log(Uint8Array.from([1, 2, 3], (x) => x * x).join(","), Int8Array.from([100, 50], (x, i) => x * (i + 2)).join(","), Uint8Array.from(a, (x) => x + 1).join(","));
const squares = Uint16Array.from([1, 2, 3, 4], (x) => x * x);
console.log(squares.join(","), squares instanceof Uint16Array, squares.length);
// Generated with a loop
function range(n: number): Uint8Array {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = i;
  return out;
}
console.log(range(5).join(","), range(0).length, range(300)[299]);
// A number array turned into bytes after map / filter
const words = ["alpha", "be", "gamma", "d"];
const lens = new Uint8Array(words.map((w) => w.length));
console.log(lens.join(","), new Uint8Array(words.filter((w) => w.length > 2).map((w) => w.length)).join(","));
// Spread into other arrays, used as the source of a variadic function
const plain = [0, ...a, 255];
console.log(plain.join(","), Math.max(...plain), [...a, ...b].length, Math.max(...a), Math.min(...b, 500));
const sink: number[] = [];
sink.push(...a);
sink.push(7, ...b.subarray(1));
console.log(sink.join(","));
// Truncation and widening when converting between types
const wide = new Uint16Array([0x1234, 0xabcd]);
const narrow = new Uint8Array(wide);
const raw = new Uint8Array(wide.buffer);
console.log(narrow.join(","), raw.join(","), new Uint16Array(narrow).join(","), new Uint32Array(wide).join(","));
// Built from a string's character codes
function ascii(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out;
}
console.log(ascii("Hi!").join(","), ascii("").length);

// Array methods that move or compare elements without running user code (shift, unshift, at, includes, lastIndexOf) keep a
// known array from escaping (src/predict.rs array_native); a position argument with valueOf does not.
class Buf {
  items: { n: number }[] = [];
  names: string[] = ["a", "b"];
  add(n: number) { this.items.push({ n }); this.items.unshift({ n: -n }); }
  take() { return this.items.shift(); }
  has(s: string) { return this.names.includes(s) || this.names.lastIndexOf(s) >= 0; }
}
const b = new Buf();
let t = 0;
for (let i = 0; i < 50; i++) {
  b.add(i);
  const x = b.take();
  t += x ? x.n : 0;
  if (b.has(i % 3 === 0 ? "a" : "z")) t += 1;
}
console.log(t, b.items.length, b.items.at(-1)?.n, b.items.at(0)?.n);
// a position argument whose valueOf changes the array
const arr: any[] = [{ k: 1 }, { k: 2 }];
const pos = { valueOf() { arr.push({ k: 99 }); return -1; } };
console.log(arr.at(pos as any).k, arr.includes(arr[0], pos as any), arr.length);
const ys: number[] = [3, 4];
ys.unshift(1, 2);
console.log(ys.join(","), ys.shift(), ys.at(5), ys.lastIndexOf(4), [].shift());

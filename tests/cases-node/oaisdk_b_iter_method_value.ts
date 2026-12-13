// `x[Symbol.iterator]` read as a value, then called with `.call(x)` (openai internal/headers.ts snapshots the iterable protocol this way).
type Src = Headers | Record<string, string> | undefined;
function rows(src: Src): string {
  if (!src) return "none";
  const iterator: (() => Iterator<[string, string]>) | undefined = Symbol.iterator in src ? src[Symbol.iterator] : undefined;
  if (typeof iterator !== "function") return "record " + Object.keys(src).join(",");
  const iter: Iterable<[string, string]> = { [Symbol.iterator]: () => iterator.call(src) };
  const out: string[] = [];
  for (const [k, v] of iter) out.push(k + "=" + v);
  for (const [k] of iter) out.push(k);
  return out.join(" ");
}
console.log(rows(new Headers({ "X-B": "2", a: "1" })));
console.log(rows({ c: "3", d: "4" }));
console.log(rows(undefined));

class Bag {
  items: number[] = [];
  *[Symbol.iterator](): IterableIterator<number> {
    for (const x of this.items) yield x * 10;
  }
}
function sum(b: Bag): number {
  const it = b[Symbol.iterator];
  let s = 0;
  const first = it.call(b);
  for (let r = first.next(); !r.done; r = first.next()) s += r.value;
  return s;
}
const bag = new Bag();
bag.items.push(1, 2, 3);
console.log(sum(bag), typeof bag[Symbol.iterator]);
const arr = [5, 6];
const ai = arr[Symbol.iterator];
const ait: Iterable<number> = { [Symbol.iterator]: () => ai.call(arr) };
console.log([...ait].join("+"), [...ait].length);

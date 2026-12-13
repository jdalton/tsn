export {};
// Map / Set iterators over a collection that is changed, compacted and cleared between their steps, against the spec's
// list of entries with empty markers.
let seed = 12345;
function rnd(n: number): number {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return (seed >>> 8) % n;
}
class Model {
  list: (number | null)[] = [];
  has(k: number): boolean { return this.list.indexOf(k) >= 0; }
  set(k: number): void { if (!this.has(k)) this.list.push(k); }
  del(k: number): void { const i = this.list.indexOf(k); if (i >= 0) this.list[i] = null; }
  clear(): void { for (let i = 0; i < this.list.length; i++) this.list[i] = null; }
}
class ModelIter {
  pos = 0;
  done = false;
  constructor(readonly m: Model) {}
  next(): number | undefined {
    while (!this.done && this.pos < this.m.list.length) {
      const k = this.m.list[this.pos++];
      if (k !== null) return k;
    }
    this.done = true;
    return undefined;
  }
}
let bad = 0;
for (let round = 0; round < 3; round++) {
  const m = new Map<number, number>(), s = new Set<number>(), md = new Model();
  const its: { a: IterableIterator<number>; b: IterableIterator<[number, number]>; c: ModelIter }[] = [];
  let log = "";
  for (let i = 0; i < 260; i++) {
    const op = rnd(16), k = rnd(round === 0 ? 12 : 40);
    if (op < 6) { m.set(k, k * 2); s.add(k); md.set(k); }
    else if (op < 10) { m.delete(k); s.delete(k); md.del(k); }
    else if (op < 11 && rnd(4) === 0) { m.clear(); s.clear(); md.clear(); }
    else if (op < 12 && its.length < 5) its.push({ a: s.values(), b: m.entries(), c: new ModelIter(md) });
    else if (its.length) {
      const j = rnd(its.length), t = its[j];
      const x = t.a.next(), y = t.b.next(), z = t.c.next();
      if (x.value !== z || (y.value ? y.value[0] : undefined) !== z || x.done !== t.c.done) bad++;
      if (y.value && y.value[1] !== z! * 2) bad++;
      log += (z === undefined ? "." : z) + " ";
      if (t.c.done && rnd(2)) its.splice(j, 1);
    }
    if (m.size !== s.size) bad++;
  }
  console.log(round, m.size, [...m.keys()].join(), log.length);
}
console.log("bad", bad);

// the oldest entry of a Map used as a queue, many more entries than are ever in it
const q = new Map<string, number>();
let sum = 0;
for (let i = 0; i < 300; i++) {
  q.set("k" + i, i);
  if (q.size > 10) {
    const k = q.keys().next().value!;
    sum += q.get(k)!;
    q.delete(k);
  }
}
console.log(sum, q.size, [...q.values()].join());

// a Set that is walked, cleared and filled again
const dirty = new Set<number>();
let seen = 0;
for (let i = 0; i < 40; i++) {
  for (let j = 0; j < 5; j++) dirty.add(i + j);
  for (const x of dirty) seen += x;
  dirty.clear();
}
console.log(seen, dirty.size);

// forEach sees what its callback adds, also after a clear
const f = new Map<number, string>([[1, "a"], [2, "b"], [3, "c"]]);
const order: string[] = [];
f.forEach((v, k) => {
  order.push(k + v);
  if (k === 2) {
    f.clear();
    for (let i = 10; i < 30; i++) f.set(i, "x");
    for (let i = 10; i < 28; i++) f.delete(i);
  }
  if (k === 28) for (let i = 40; i < 60; i++) { f.set(i, "y"); if (i < 58) f.delete(i); }
});
console.log(order.join(" "), f.size);
const it = f.keys();
console.log(it.next().value, f.delete(28), f.delete(29), it.next().value, it.next().value, it.next().done);
f.set(99, "z");
console.log(it.next().done, [...f].join(";"));
// an iterator made and dropped in the middle, big table cleared
const big = new Map<number, number>();
for (let i = 0; i < 100; i++) big.set(i, i);
const bi = big.values();
bi.next(); bi.next();
big.clear();
big.set(7, 70);
console.log(bi.next(), bi.next(), big.size);

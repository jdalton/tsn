export {};
// generator / async / async generator methods in classes (instance, static, private, computed) and object literals
class Bag {
  items: number[] = [];
  constructor(...xs: number[]) { this.items = xs; }
  *[Symbol.iterator]() { for (const x of this.items) yield x; }
  *pairs() { for (let i = 0; i + 1 < this.items.length; i += 2) yield [this.items[i], this.items[i + 1]]; }
  static *range(n: number) { for (let i = 0; i < n; i++) yield i; }
  async total() { let s = 0; for (const x of this.items) s += await Promise.resolve(x); return s; }
  static async make(n: number) { await null; return new Bag(...Bag.range(n)); }
  async *slowly() { for (const x of this.items) { await null; yield x * 10; } }
  #secret = 7;
  async #peek() { await null; return this.#secret; }
  *#gen() { yield this.#secret; yield this.#secret + 1; }
  async reveal() { return [await this.#peek(), ...this.#gen()]; }
}
class Sub extends Bag {
  async total() { const base = await super.total(); return base * 2; }
  *pairs() { yield* super.pairs(); yield [-1, -1]; }
}
const lit = {
  base: 100,
  *count(n: number) { for (let i = 0; i < n; i++) yield this.base + i; },
  async later(x: number) { await null; return this.base + x; },
  async *stream() { yield 1; await null; yield 2; },
  ["dyn" + "Gen"]: function* () { yield "d"; },
};
async function main() {
  const b = new Bag(1, 2, 3, 4);
  console.log([...b], [...b.pairs()], [...Bag.range(3)]);
  console.log(await b.total(), (await Bag.make(4)).items);
  const out: number[] = [];
  const it = b.slowly();
  for (let r = await it.next(); !r.done; r = await it.next()) out.push(r.value);
  console.log(out, await b.reveal());
  const s = new Sub(5, 6);
  console.log(await s.total(), [...s.pairs()]);
  console.log([...lit.count(3)], await lit.later(5), [...(lit as any).dynGen()]);
  const st: number[] = [];
  const it2 = lit.stream();
  for (let r = await it2.next(); !r.done; r = await it2.next()) st.push(r.value);
  console.log(st, typeof lit.count, Object.keys(lit));
  const g = b.pairs();
  console.log(g.next(), g.next(), g.next());
}
main();

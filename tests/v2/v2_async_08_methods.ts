export {};
// async / generator / async generator methods in classes and object literals: this, arguments, super, static, private
class Base {
  name = "base";
  async greet(x: number): Promise<string> {
    await null;
    return this.name + ":" + x;
  }
  *count(n: number) {
    for (let i = 0; i < n; i++) yield this.name + i;
  }
}
class Derived extends Base {
  name = "derived";
  #secret = 7;
  async greet(x: number): Promise<string> {
    const s = await super.greet(x * 2);
    return "[" + s + "]" + (await this.#hidden());
  }
  async #hidden() {
    return this.#secret;
  }
  static async make(): Promise<Derived> {
    await Promise.resolve();
    return new Derived();
  }
  async *pages(n: number) {
    for (let i = 0; i < n; i++) {
      await new Promise((r) => setTimeout(r, 1));
      yield { page: i, by: this.name };
    }
  }
  *[Symbol.iterator]() {
    yield* super.count(2);
    yield "end";
  }
  async args(..._xs: number[]) {
    // arrow `this` inside an async method
    const f = async () => this.name + _xs.length;
    return await f();
  }
}
const obj = {
  n: 3,
  async twice(x: number) {
    await null;
    return x * 2 * this.n;
  },
  *gen() {
    yield this.n;
    yield this.n + 1;
  },
  async *agen() {
    yield await this.twice(1);
  },
  async ["computed" + 1]() {
    return "computed";
  },
};
async function main() {
  const d = await Derived.make();
  console.log(await d.greet(5));
  console.log(await new Base().greet(1));
  const g = d.count(3);
  console.log(g.next().value, g.next().value, g.next().value, g.next().done);
  const p = d.pages(2);
  console.log(await p.next(), await p.next(), await p.next());
  console.log(await d.args(1, 2, 3));
  console.log(await obj.twice(4));
  const og = obj.gen();
  console.log(og.next(), og.next(), og.next());
  const oa = obj.agen();
  console.log(await oa.next(), await oa.next());
  console.log(await (obj as any).computed1());
  console.log(typeof Derived.prototype.greet, Derived.make.name, obj.agen.name, Object.keys(obj).join(","));
  const it = d[Symbol.iterator]();
  console.log(it.next().value, it.next().value, it.next().value, it.next().done);
}
main();

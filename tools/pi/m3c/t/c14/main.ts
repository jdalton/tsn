// A then-callback returning `T | Promise<T>` (openai's APIPromise.parse: `responsePromise.then((data) => this.parseResponse(client, data))`,
// parseResponse: `(…) => PromiseOrValue<T>`): a returned promise is adopted, the chained promise resolves to its value.
type PromiseOrValue<T> = T | Promise<T>;
class Box {
  n: number;
  constructor(n: number) {
    this.n = n;
  }
}
class Holder<T> {
  private parse: (x: number) => PromiseOrValue<T>;
  constructor(parse: (x: number) => PromiseOrValue<T>) {
    this.parse = parse;
  }
  run(p: Promise<number>): Promise<T> {
    return p.then((x) => this.parse(x)) as any as Promise<T>;
  }
  async withExtra(p: Promise<number>): Promise<{ data: T; extra: string }> {
    const [data, extra] = await Promise.all([this.run(p), Promise.resolve("e")]);
    return { data, extra };
  }
}
async function main(): Promise<void> {
  const h = new Holder<Box>(async (x) => new Box(x * 2));
  const b = await h.run(Promise.resolve(4));
  console.log(b instanceof Box, b.n);
  const w = await h.withExtra(Promise.resolve(5));
  console.log(w.data.n, w.extra);
  const sync = new Holder<Box>((x) => new Box(x + 1));
  console.log((await sync.run(Promise.resolve(1))).n);
  const nested = new Holder<string>((x) => Promise.resolve("s" + x));
  console.log(await nested.run(Promise.resolve(7)));
}
main();

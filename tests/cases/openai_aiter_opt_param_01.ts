// `[Symbol.asyncIterator](options?)` with optional parameters, not itself a generator (the openai SDK's Stream and its websocket
// clients: `[Symbol.asyncIterator](): AsyncIterator<Item> { return this.iterator(); }`, `[Symbol.asyncIterator](options?: O)`).
// for await calls it without arguments.
interface Opts {
  limit?: number;
}
class Numbers {
  readonly n: number;
  constructor(n: number) {
    this.n = n;
  }
  async *gen(limit: number): AsyncGenerator<number> {
    for (let i = 0; i < limit; i++) yield i * this.n;
  }
  [Symbol.asyncIterator](options?: Opts): AsyncGenerator<number> {
    return this.gen(options?.limit ?? 3);
  }
}
class Sub extends Numbers {
  [Symbol.asyncIterator](options?: Opts): AsyncGenerator<number> {
    console.log("sub", options === undefined);
    return this.gen(options?.limit ?? 3);
  }
}
// a `this:` parameter only (ChatCompletionStream's `[Symbol.asyncIterator](this: ChatCompletionStream<ParsedT>)`)
class Third {
  async *gen(): AsyncGenerator<string> {
    yield "x";
    yield "y";
  }
  [Symbol.asyncIterator](this: Third): AsyncGenerator<string> {
    return this.gen();
  }
}
async function main(): Promise<void> {
  for await (const x of new Numbers(2)) console.log("a", x);
  const base: Numbers = new Sub(5);
  for await (const x of base) console.log("b", x);
  for await (const x of new Third()) console.log("t", x);
}
main();

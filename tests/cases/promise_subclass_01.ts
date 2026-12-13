// A Promise subclass that overrides then / catch / finally (the shape of @anthropic-ai/sdk's and openai's APIPromise):
// constructed with a no-op executor, all three delegate to a lazily parsed promise; asResponse() hands out the raw promise.
type Props = { status: number; body: string };

class LazyPromise<T> extends Promise<T> {
  private parsed: Promise<T> | undefined;
  #raw: Promise<Props>;
  #parse: (p: Props) => T;

  constructor(raw: Promise<Props>, parse: (p: Props) => T) {
    super((resolve) => {
      console.log("executor runs");
      resolve(null as any);
    });
    this.#raw = raw;
    this.#parse = parse;
  }

  asResponse(): Promise<Props> {
    return this.#raw.then((p) => p);
  }

  private parse(): Promise<T> {
    if (!this.parsed) {
      console.log("parsing");
      this.parsed = this.#raw.then((p) => this.#parse(p));
    }
    return this.parsed;
  }

  override then<R1 = T, R2 = never>(
    onfulfilled?: ((value: T) => R1 | PromiseLike<R1>) | undefined | null,
    onrejected?: ((reason: any) => R2 | PromiseLike<R2>) | undefined | null,
  ): Promise<R1 | R2> {
    return this.parse().then(onfulfilled, onrejected);
  }

  override catch<R = never>(onrejected?: ((reason: any) => R | PromiseLike<R>) | undefined | null): Promise<T | R> {
    return this.parse().catch(onrejected);
  }

  override finally(onfinally?: (() => void) | undefined | null): Promise<T> {
    return this.parse().finally(onfinally);
  }
}

function request(status: number): LazyPromise<{ n: number }> {
  return new LazyPromise(Promise.resolve({ status, body: '{"n":7}' }), (p) => JSON.parse(p.body) as { n: number });
}

async function main(): Promise<void> {
  console.log("start");
  const p = request(200);
  console.log("built");
  const r = await p.asResponse();
  console.log("raw", r.status, r.body);
  const v = await p.then((x) => x.n * 2);
  console.log("then", v);
  await p.finally(() => console.log("finally"));
  const bad = new LazyPromise(Promise.reject(new Error("boom")), (q) => ({ status: q.status }));
  const c = await bad.catch((e: Error) => "caught " + e.message);
  console.log(c);
}
main();

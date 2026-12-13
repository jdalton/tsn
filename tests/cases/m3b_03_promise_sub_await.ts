// openai client.ts responsePromise: `const data = await promise` where promise is an APIPromise (a Promise subclass overriding
// then / catch / finally). await treats it as a thenable: a microtask calls its then; the interleaving with other microtasks is
// checked against Node, and so are a rejection and an exception thrown by then itself.
type Props = { status: number; body: string };

class LazyPromise<T> extends Promise<T> {
  private parsed: Promise<T> | undefined;
  #raw: Promise<Props>;
  #parse: (p: Props) => T;
  constructor(raw: Promise<Props>, parse: (p: Props) => T) {
    super((resolve) => {
      resolve(null as any);
    });
    this.#raw = raw;
    this.#parse = parse;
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
    console.log("then called");
    return this.parse().then(onfulfilled, onrejected);
  }
  override catch<R = never>(onrejected?: ((reason: any) => R | PromiseLike<R>) | undefined | null): Promise<T | R> {
    return this.parse().catch(onrejected);
  }
  override finally(onfinally?: (() => void) | undefined | null): Promise<T> {
    return this.parse().finally(onfinally);
  }
}

type Data = { n: number; tag: string };
function request(body: string): LazyPromise<Data> {
  return new LazyPromise(Promise.resolve({ status: 200, body }), (p) => JSON.parse(p.body) as Data);
}

async function withResponse(p: LazyPromise<Data>): Promise<{ data: Data; status: number }> {
  const data = await p;
  return { data, status: 200 };
}

async function main(): Promise<void> {
  const p = request('{"n":7,"tag":"a"}');
  console.log("built");
  void Promise.resolve().then(() => console.log("tick 1")).then(() => console.log("tick 2")).then(() => console.log("tick 3")).then(() => console.log("tick 4"));
  const data = await p;
  console.log("awaited", data.n, data.tag);
  const r = await withResponse(request('{"n":8,"tag":"b"}'));
  console.log("withResponse", r.data.n, r.data.tag, r.status);
  try {
    await new LazyPromise<Data>(Promise.reject(new Error("boom")), (q) => ({ n: q.status, tag: "" }));
  } catch (e) {
    console.log("caught", (e as Error).message);
  }
  try {
    await request("not json");
  } catch (e) {
    console.log("parse error", e instanceof SyntaxError);
  }
}
main();

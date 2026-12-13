// An async arrow returning `(await f()).result()` where f returns `Stream | Promise<Stream>` and result() is a generic class's
// Promise<R> (pi's compaction completeSummarization: `(await streamFn(...)).result()` over EventStream<T, R>).
class Stream<T, R = T> {
  private p: Promise<R>;
  private res!: (r: R) => void;
  constructor() {
    this.p = new Promise((resolve) => {
      this.res = resolve;
    });
  }
  end(r: R): void {
    this.res(r);
  }
  result(): Promise<R> {
    return this.p;
  }
}
interface Msg {
  text: string;
  n: number;
}
type Ev = { type: string };
class MsgStream extends Stream<Ev, Msg> {}
type Fn = (x: number) => MsgStream | Promise<MsgStream>;

function fallback(n: number): Promise<Msg> {
  return Promise.resolve({ text: "fallback", n });
}

async function complete(fn?: Fn): Promise<Msg> {
  const produce = async (): Promise<Msg> => (fn ? (await fn(2)).result() : fallback(1));
  return produce();
}

const sync: Fn = (x) => {
  const s = new MsgStream();
  s.end({ text: "sync", n: x });
  return s;
};
const asy: Fn = async (x) => {
  const s = new MsgStream();
  setTimeout(() => s.end({ text: "async", n: x * 10 }), 0);
  return s;
};

async function main() {
  const a = await complete(sync);
  console.log(a.text, a.n);
  const b = await complete(asy);
  console.log(b.text, b.n);
  const c = await complete();
  console.log(c.text, c.n);
}
main();

// pi ai/src/api/lazy.ts: a stream class (implements AsyncIterable via an async generator method, plus result()) returned from
// `async () => (await load()).stream()` where `() => Promise<AsyncIterable<E>>` is wanted; the consumer iterates with for await
// and calls result() after a typeof guard.
type Ev = { type: "text"; text: string } | { type: "done"; message: string } | { type: "error"; error: string };
class Fifo<T> {
  private items: T[] = [];
  get length(): number { return this.items.length; }
  enqueue(v: T): void { this.items.push(v); }
  dequeue(): T | undefined { return this.items.shift(); }
}
class EventStream<T, R = T> implements AsyncIterable<T> {
  private queue = new Fifo<T>();
  private waiting = new Fifo<(value: IteratorResult<T>) => void>();
  protected done = false;
  private finalResult: Promise<R>;
  private resolveFinal!: (r: R) => void;
  private isComplete: (e: T) => boolean;
  private extract: (e: T) => R;
  constructor(isComplete: (e: T) => boolean, extract: (e: T) => R) {
    this.isComplete = isComplete;
    this.extract = extract;
    this.finalResult = new Promise((resolve) => { this.resolveFinal = resolve; });
  }
  push(e: T): void {
    if (this.done) return;
    if (this.isComplete(e)) { this.done = true; this.resolveFinal(this.extract(e)); }
    const w = this.waiting.dequeue();
    if (w) w({ value: e, done: false }); else this.queue.enqueue(e);
  }
  end(result?: R): void {
    this.done = true;
    if (result !== undefined) this.resolveFinal(result);
    while (this.waiting.length > 0) this.waiting.dequeue()!({ value: undefined as any, done: true });
  }
  async *[Symbol.asyncIterator](): AsyncIterator<T> {
    while (true) {
      if (this.queue.length > 0) yield this.queue.dequeue()!;
      else if (this.done) return;
      else {
        const r = await new Promise<IteratorResult<T>>((resolve) => this.waiting.enqueue(resolve));
        if (r.done) return;
        yield r.value;
      }
    }
  }
  result(): Promise<R> { return this.finalResult; }
}
class MsgStream extends EventStream<Ev, string> {
  constructor() {
    super((e) => e.type === "done" || e.type === "error", (e) => (e.type === "done" ? e.message : e.type === "error" ? e.error : "?"));
  }
}
function hasResult(source: AsyncIterable<Ev>): source is AsyncIterable<Ev> & { result(): Promise<string> } {
  return typeof (source as { result?: unknown }).result === "function";
}
async function forward(target: MsgStream, source: AsyncIterable<Ev>): Promise<void> {
  let result: string | undefined;
  for await (const e of source) {
    target.push(e);
    if (e.type === "done") result = e.message;
  }
  if (hasResult(source)) result = await source.result();
  target.end(result);
}
function lazyStream(setup: () => Promise<AsyncIterable<Ev>>): MsgStream {
  const outer = new MsgStream();
  setup()
    .then((inner) => forward(outer, inner))
    .catch((err) => { outer.push({ type: "error", error: String(err) }); outer.end("failed"); });
  return outer;
}
interface Impl { stream(n: number): MsgStream }
const impl: Impl = {
  stream(n: number): MsgStream {
    const s = new MsgStream();
    setTimeout(() => { for (let i = 0; i < n; i++) s.push({ type: "text", text: `t${i}` }); s.push({ type: "done", message: `done${n}` }); s.end(); }, 0);
    return s;
  },
};
async function load(): Promise<Impl> { return impl; }
async function main() {
  const s = lazyStream(async () => (await load()).stream(3));
  for await (const e of s) console.log(e.type, e.type === "text" ? e.text : "");
  console.log("result", await s.result());
  const bad = lazyStream(async () => { throw new Error("no module"); });
  for await (const e of bad) console.log(e.type, e.type === "error" ? e.error : "");
  console.log("result", await bad.result());
}
main();

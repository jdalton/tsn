export {};
// Microtask counts of the constructs between a stream producer and its consumer (pi's EventStream over a fetch body):
// each probe logs the tick (a self-requeueing microtask counter) at which its steps happen; Node's numbers are the spec's
// (and Node's built-ins') — any difference reorders events of programs that race a producer against a consumer.
let tick = 0;
let running = false;
// (capped: a microtask that requeues itself forever would starve timers and I/O)
function counter() {
  if (!running || tick >= 500) return;
  tick++;
  queueMicrotask(counter);
}
async function probe(name: string, f: (log: (s: string) => void) => Promise<void>) {
  const out: string[] = [];
  tick = 0;
  running = true;
  queueMicrotask(counter);
  await f((s) => out.push(`${s}@${tick}`));
  running = false;
  await new Promise((r) => setTimeout(r, 5));
  console.log(name.padEnd(22), out.join(" "));
}

async function* gen3() {
  yield 1;
  yield 2;
  yield 3;
}
async function* genAwait() {
  for (const x of [1, 2]) yield await Promise.resolve(x);
}
async function* delegating() {
  yield* gen3();
}
const syncIterable = { [Symbol.iterator]: function* () { yield 1; yield Promise.resolve(2); } };

await probe("await-value", async (log) => { log("a"); await 1; log("b"); await undefined; log("c"); });
await probe("await-promise", async (log) => { log("a"); await Promise.resolve(1); log("b"); });
await probe("await-thenable", async (log) => { log("a"); await { then(r: (v: number) => void) { r(1); } }; log("b"); });
await probe("async-return-promise", async (log) => {
  const f = async () => Promise.resolve(1);
  const g = async () => 1;
  f().then(() => log("f"));
  g().then(() => log("g"));
  await new Promise((r) => setTimeout(r, 1));
});
await probe("for-await-gen", async (log) => { for await (const x of gen3()) log(`x${x}`); log("end"); });
await probe("for-await-genawait", async (log) => { for await (const x of genAwait()) log(`x${x}`); log("end"); });
await probe("for-await-yield*", async (log) => { for await (const x of delegating()) log(`x${x}`); log("end"); });
await probe("for-await-sync", async (log) => { for await (const x of syncIterable) log(`x${x}`); log("end"); });
await probe("gen-next-manual", async (log) => {
  const it = gen3();
  it.next().then((r) => log(`n${r.value}`));
  it.next().then((r) => log(`n${r.value}`));
  it.return(undefined).then((r) => log(`r${r.value}`));
  await new Promise((r) => setTimeout(r, 1));
});
// the EventStream pattern: a queue + waiters, consumed by an async generator
class Q<T> {
  queue: T[] = [];
  waiting: ((v: IteratorResult<T>) => void)[] = [];
  done = false;
  push(v: T) {
    const w = this.waiting.shift();
    if (w) w({ value: v, done: false });
    else this.queue.push(v);
  }
  end() {
    this.done = true;
    for (const w of this.waiting.splice(0)) w({ value: undefined as never, done: true });
  }
  async *[Symbol.asyncIterator]() {
    while (true) {
      if (this.queue.length > 0) yield this.queue.shift()!;
      else if (this.done) return;
      else {
        const r = await new Promise<IteratorResult<T>>((res) => this.waiting.push(res));
        if (r.done) return;
        yield r.value;
      }
    }
  }
}
await probe("eventstream", async (log) => {
  const q = new Q<string>();
  const consumer = (async () => { for await (const e of q) log(`c:${e}`); log("c:end"); })();
  await null;
  q.push("start");
  for await (const x of gen3()) { log(`p${x}`); q.push(`e${x}`); }
  q.end();
  await consumer;
});
await probe("readablestream", async (log) => {
  const rs = new ReadableStream<number>({ start(c) { c.enqueue(1); c.enqueue(2); c.close(); } });
  const r = rs.getReader();
  r.read().then((x) => log(`r${x.value}`));
  r.read().then((x) => log(`r${x.value}`));
  r.read().then((x) => log(`d${x.done}`));
  await new Promise((r) => setTimeout(r, 1));
});
// (not yet as Node 24: the async iterator of a ReadableStream, pipeThrough / TransformStream and Response bodies take
// other microtask counts in lib's web streams — docs/REPORT-v2pi.md §19)

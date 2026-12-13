// Locals of an async function used inside / after a `for await` loop over a class-based async iterable
// (pi-agent's streamAssistantResponse: `const result = async () => ...` awaited inside the loop; main: a context object passed on)
class Stream<T> implements AsyncIterable<T> {
  private queue: T[] = [];
  private waiting: ((r: IteratorResult<T>) => void)[] = [];
  protected done = false;
  push(x: T): void {
    const w = this.waiting.shift();
    if (w) w({ value: x, done: false });
    else this.queue.push(x);
  }
  end(): void {
    this.done = true;
    while (this.waiting.length > 0) this.waiting.shift()!({ value: undefined as any, done: true });
  }
  async result(): Promise<string> { return "R"; }
  async *[Symbol.asyncIterator](): AsyncIterator<T> {
    while (true) {
      if (this.queue.length > 0) yield this.queue.shift()!;
      else if (this.done) return;
      else {
        const r = await new Promise<IteratorResult<T>>((resolve) => this.waiting.push(resolve));
        if (r.done) return;
        yield r.value;
      }
    }
  }
}
function make(n: number): Stream<number> {
  const s = new Stream<number>();
  queueMicrotask(() => {
    for (let i = 0; i < n; i++) s.push(i);
    s.end();
  });
  return s;
}
async function respond(ctx: { log: string[] }, level?: string): Promise<string> {
  const response = make(3);
  const result = async () => Object.assign({ r: await response.result() }, { level: level ?? "off" });
  for await (const ev of response) {
    ctx.log.push("ev" + ev);
    if (ev === 2) {
      const fin = await result();
      return fin.r + ":" + fin.level;
    }
  }
  return "none";
}
async function main(): Promise<void> {
  const context = { log: [] as string[], tools: [1, 2] };
  const out = await respond(context);
  for await (const x of make(2)) context.log.push("m" + x);
  console.log(out, context.log.join(","), context.tools.length);
}
main();

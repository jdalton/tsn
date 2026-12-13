// drivers/pi.ts consumes pi-ai's AssistantMessageEventStream, a class with #private fields and [Symbol.asyncIterator]()).
// The async iteration protocol over objects defined elsewhere (9 generator sites).
class EventStream<T> {
  #queue: T[] = [];
  #done = false;
  push(v: T) {
    this.#queue.push(v);
  }
  end() {
    this.#done = true;
  }
  async *[Symbol.asyncIterator](): AsyncGenerator<T> {
    while (this.#queue.length > 0 || !this.#done) {
      const v = this.#queue.shift();
      if (v !== undefined) yield v;
      else await new Promise((r) => setTimeout(r, 1));
    }
  }
}
async function* chunks(n: number): AsyncGenerator<string> {
  for (let i = 0; i < n; i++) yield `c${i}`;
}
async function main() {
  const s = new EventStream<{ type: string }>();
  s.push({ type: "start" });
  setTimeout(() => {
    s.push({ type: "delta" });
    s.end();
  }, 2);
  const it = s[Symbol.asyncIterator]();
  console.log(typeof it.next, Symbol.asyncIterator in s);
  for await (const e of it) console.log(e.type);
  const got: string[] = [];
  for await (const c of chunks(3)) got.push(c);
  console.log(got.join(","), Object.prototype.toString.call(chunks(1)));
}
main();

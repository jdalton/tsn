// An object literal declared as AsyncIterableIterator with async next() / return() and `[Symbol.asyncIterator]() { return this; }`,
// wrapping a reader (the openai SDK's core/streaming.ts createAbortableSSESource), consumed by for await.
type Bytes = Uint8Array;
function wrap(chunks: Bytes[], signal: AbortSignal): AsyncIterableIterator<Bytes> {
  let i = 0;
  const ended: IteratorResult<Bytes> = { value: undefined, done: true };
  const source = {
    next: async (): Promise<IteratorResult<Bytes>> => (i < chunks.length ? { value: chunks[i++], done: false } : { value: undefined, done: true }),
    return: async () => undefined,
  };
  const iterator: AsyncIterableIterator<Bytes> = {
    async next() {
      if (signal.aborted) {
        return ended;
      }
      const result = await source.next();
      if (result.done) {
        return ended;
      }
      return { value: result.value, done: false };
    },
    async return() {
      await source.return();
      return ended;
    },
    [Symbol.asyncIterator]() {
      return this;
    },
  };
  return iterator;
}

async function main(): Promise<void> {
  const enc = new TextEncoder();
  const c = new AbortController();
  let out = "";
  for await (const b of wrap([enc.encode("ab"), enc.encode("cd"), enc.encode("ef")], c.signal)) {
    out += new TextDecoder().decode(b);
    if (out.length >= 4) break;
  }
  console.log(out);
  c.abort();
  let n = 0;
  for await (const _ of wrap([enc.encode("x")], c.signal)) n++;
  console.log(n);
  // tick order against a concurrent chain (no extra wrapping ticks)
  const log: string[] = [];
  const ticker = (async () => {
    for (let i = 0; i < 8; i++) {
      await null;
      log.push("t" + i);
    }
  })();
  for await (const b of wrap([enc.encode("1"), enc.encode("2")], new AbortController().signal)) log.push("v" + new TextDecoder().decode(b));
  log.push("end");
  await ticker;
  console.log(log.join(","));
}
main();

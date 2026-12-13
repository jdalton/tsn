// x[Symbol.asyncIterator]() on an AsyncIterableIterator value (openai's createAbortableSSESource:
// `ReadableStreamToAsyncIterable<Bytes>(body)[Symbol.asyncIterator]()`), then driven by next().
async function* gen(): AsyncGenerator<number> {
  yield 10;
  yield 20;
}

function iterable<T>(g: AsyncGenerator<T>): AsyncIterableIterator<T> {
  return g;
}

async function main() {
  const g = gen();
  const it = iterable(g)[Symbol.asyncIterator]();
  console.log(it === g);
  let r = await it.next();
  while (!r.done) {
    console.log(r.value);
    r = await it.next();
  }
}
main();

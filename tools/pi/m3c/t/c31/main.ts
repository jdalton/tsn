// An iterable that is sync or async (openai's shims.ts ReadableStreamFrom): `Symbol.asyncIterator in it` picks the iterator.
// The union is a dynamic value: `in` sees an async generator's view (agendyn.rs), and the sync arm's `it[Symbol.iterator]()`
// converts the dynamic value to an iterator first (it was handed to tsn_iter_get as is: invalid C). Calling next() on a sync
// iterator through a dynamic value is still an explicit stop, so only the async arm runs here.
async function drain<T>(iterable: Iterable<T> | AsyncIterable<T>): Promise<T[]> {
  const iter: AsyncIterator<T> | Iterator<T> =
    Symbol.asyncIterator in iterable ? iterable[Symbol.asyncIterator]() : iterable[Symbol.iterator]();
  const out: T[] = [];
  while (true) {
    const r = await iter.next();
    if (r.done) break;
    out.push(r.value);
  }
  return out;
}
async function* agen(): AsyncGenerator<Uint8Array> {
  yield new Uint8Array([1, 2]);
}
async function main(): Promise<void> {
  console.log((await drain(agen())).length);
}
main();

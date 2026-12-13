// A conditional expression whose one branch cannot take the result's representation (an async iterator in a union held as a dynamic
// value, the shape of openai's createAbortableSSESource): the other branch, the one taken, runs normally.
async function* gen(): AsyncGenerator<number> {
  yield 1;
}

function iterable(): AsyncIterableIterator<number> {
  return gen();
}

function pick(useObj: boolean) {
  const source = useObj
    ? { next: () => Promise.resolve({ value: 7, done: false }), return: () => Promise.resolve() }
    : iterable()[Symbol.asyncIterator]();
  return source;
}

async function main() {
  const s = pick(true);
  const r = await s.next();
  console.log(r.value, r.done);
  await s.return?.();
  console.log("closed");
}
main();

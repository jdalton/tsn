export {};
// Promise combinators over any iterable (generators, Sets, strings, user iterators), Promise.withResolvers,
// AggregateError over an iterable
function* gen() {
  console.log("gen start");
  yield 1;
  yield Promise.resolve(2);
  console.log("gen end");
  yield 3;
}
async function main() {
  console.log(await Promise.all(gen()));
  console.log(await Promise.all(new Set([4, 5])));
  console.log(await Promise.all("ab"));
  console.log(await Promise.race(gen()));
  console.log(await Promise.allSettled(new Map([["k", 1]]).values()));
  try {
    await Promise.any(new Set([Promise.reject(new Error("x")), Promise.reject(new Error("y"))]));
  } catch (e) {
    const ag = e as AggregateError;
    console.log(ag.name, ag.message, ag.errors.length);
  }
  try {
    await Promise.all({} as any);
  } catch (e) {
    console.log(String(e));
  }
  try {
    await Promise.all(5 as any);
  } catch (e) {
    console.log(String(e));
  }
  // a thenable whose then throws: the iterator is closed
  function* closing() {
    try {
      yield { then() { throw new Error("then threw"); } };
      yield 2;
    } finally {
      console.log("closing finally");
    }
  }
  try {
    await Promise.all(closing());
  } catch (e) {
    console.log("rejected:", (e as Error).message);
  }
  const { promise, resolve, reject } = (Promise as any).withResolvers() as { promise: Promise<number>; resolve: (v: number) => void; reject: (e: unknown) => void };
  setTimeout(() => resolve(42), 1);
  console.log(await promise, typeof reject);
  const w2 = (Promise as any).withResolvers() as { promise: Promise<string>; reject: (e: unknown) => void };
  w2.reject(new Error("nope"));
  await w2.promise.catch((e: Error) => console.log("withResolvers reject", e.message));
  const agg = new AggregateError(new Set([1, 2, 3]), "many");
  console.log(agg.errors, agg.message);
}
main();

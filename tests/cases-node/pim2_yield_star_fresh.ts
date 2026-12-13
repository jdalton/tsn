// yield* of an iterator whose values are fresh per step (a generator yielding array literals, also through a method returning it:
// Headers.entries()) into a generator with a different element representation (the openai SDK's internal/headers.ts iterateHeaders:
// `yield* values.entries()` into IterableIterator<readonly [string, string | null]>).
function* pairs(): IterableIterator<[string, string]> {
  yield ["a", "1"];
  yield ["b", "2"];
}
function* wrap(): IterableIterator<readonly [string, string | null]> {
  yield* pairs();
  yield ["c", null];
}
for (const [k, v] of wrap()) console.log(k, v);

const h = new Headers({ "x-one": "1", "x-two": "2" });
function* fromHeaders(values: Headers, nulls: Set<string>): IterableIterator<readonly [string, string | null]> {
  yield* values.entries();
  for (const name of nulls) yield [name, null];
}
for (const row of fromHeaders(h, new Set(["x-gone"]))) console.log(row[0], row[1], row.length);

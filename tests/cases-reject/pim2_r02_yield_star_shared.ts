// expect-error: conversion from array of string representation to array of dynamic value representation
// yield* of values somebody else holds (a module-level array of pairs) into a generator with another element representation: a copy
// would be a different object (the consumer could tell), so it stays refused (src/codegen/yieldfresh.rs only takes generators whose
// every yield is a literal).
const shared: [string, string][] = [["a", "1"]];
function* wrap(): IterableIterator<readonly [string, string | null]> {
  yield* shared;
  yield ["c", null];
}
for (const row of wrap()) console.log(row === shared[0]);

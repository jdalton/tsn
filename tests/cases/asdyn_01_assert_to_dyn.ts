function* entries(value: unknown): Iterable<[string | number, unknown]> {
  if (value instanceof Set) {
    for (const v of value) yield [v as string, v]
  }
}
for (const [k, v] of entries(new Set<unknown>([1, 'x', true]))) console.log(typeof k, k, v)

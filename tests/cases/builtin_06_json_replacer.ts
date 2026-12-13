function j(v: unknown): string {
  const s = JSON.stringify(v, (_k, x) =>
    typeof x === 'bigint' ? `${x}n` : x
  )
  return s === undefined ? 'undefined' : s
}

const vals: unknown[] = [1, 'x', 10n, [1, 2n, undefined, () => 1], { a: 1n, b: undefined, c: { d: 3n } }, new Date(0), new Map([[1, 2]]), /re/g, () => 1, undefined, null, [new Date(1000)]]
for (const v of vals) console.log(j(v))
console.log(JSON.stringify({ a: 1, b: 'two', c: [3] }, (k, v) => (k === 'b' ? undefined : v), 2))
console.log(JSON.stringify([1, 2], (k: string, v: unknown) => (typeof v === 'number' ? v * 10 : v)))
const rx: unknown = /x/; console.log(JSON.stringify(rx), JSON.stringify({ r: rx }))

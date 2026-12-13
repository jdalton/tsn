// Object.assign(it, { key: fs, sep: [] }) as a statement, target stored as a struct: even though the result type Item & { sep: never[] } has no representation, it is still mutated in place (yaml's parser line 796)
type Tok = { type: 'scalar'; source: string } | { type: 'sep'; source: string }
type Item = { start: Tok[]; key?: Tok | null; sep?: Tok[]; value?: Tok }
function step(items: Item[], fs: Tok) {
  const it = items[items.length - 1]
  if (!it || it.value) items.push({ start: [], key: fs, sep: [] })
  else if (it.sep) it.sep.push(fs)
  else Object.assign(it, { key: fs, sep: [] })
}
const items: Item[] = [{ start: [] }]
step(items, { type: 'scalar', source: 'a' })
items[0].sep!.push({ type: 'sep', source: ':' })
step(items, { type: 'scalar', source: 'b' })
const nv: Item = { start: [] }
nv.value = { type: 'scalar', source: 'v' }
items.push(nv)
step(items, { type: 'scalar', source: 'c' })
for (const it of items) console.log(it.key?.source, it.value?.source, 'sep' in it, it.sep?.length)

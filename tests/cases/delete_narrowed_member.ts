// delete it.key: it is narrowed to the union member where key is required (yaml's parser line 623, @ts-expect-error),
// in the type of the array element storing it, key is optional (on another member it is key?: never): deleting sets it to no value
type Tok = { source: string }
type Item =
  | { start: Tok[]; key?: never; sep?: never; value?: never }
  | { start: Tok[]; key: Tok | null; sep: Tok[]; value?: Tok }
const items: Item[] = [{ start: [] }, { start: [], key: { source: 'k' }, sep: [{ source: ':' }] }]
function show(it: Item) { return ['key' in it ? 'k:' + (it.key ? it.key.source : String(it.key)) : 'k:-', 'sep' in it ? 'sep:' + it.sep!.length : 'sep:-', it.value ? 'v:' + it.value.source : 'v:-'].join(' ') }
for (const it of items) {
  if (it.key !== undefined && it.sep) {
    const key = it.key
    const sep = it.sep
    sep.push({ source: ' ' })
    // @ts-expect-error type guard is wrong here
    delete it.key
    // @ts-expect-error type guard is wrong here
    delete it.sep
    console.log(key?.source, sep.length)
  }
}
items[0].start.push({ source: '-' })
for (const it of items) console.log(show(it), it.start.length)

// Object.assign(it, { key: null, sep: [tok] }) used as a statement (result discarded): assigns the target's fields in place (yaml's parser), and 'key' in / 'sep' in answer truthfully afterwards
type Tok = { type: 'scalar'; source: string } | { type: 'sep'; source: string }
type Item = { start: Tok[]; key?: Tok | null; sep?: Tok[]; value?: Tok }
type Coll = { type: 'flow'; items: Item[] } | { type: 'block'; indent: number; items: Item[] }
function show(it: Item) { return ['key' in it ? (it.key === null ? 'k:null' : 'k:' + it.key?.source) : 'k:-', 'sep' in it ? 'sep:' + it.sep!.length : 'sep:-', it.value ? 'v:' + it.value.source : 'v:-'].join(' ') }
function step(fc: Coll, tok: Tok) {
  const it = fc.items[fc.items.length - 1]
  if (!it || it.value) fc.items.push({ start: [], key: null, sep: [tok] })
  else if (it.sep) it.sep.push(tok)
  else Object.assign(it, { key: null, sep: [tok] })
}
const fc: Coll = { type: 'flow', items: [{ start: [] }] }
step(fc, { type: 'sep', source: ':' })
step(fc, { type: 'sep', source: ' ' })
const nv: Item = { start: [] }
nv.value = { type: "scalar", source: "x" }
fc.items.push(nv)
step(fc, { type: 'sep', source: ':' })
for (const it of fc.items) console.log(show(it))

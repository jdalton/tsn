// A union group (structs with a tag_) read by index under the few field names written out (yaml cst-visit's item?.[field], see codegen/extra.rs struct_index).
type Tok = { type: 'scalar'; source: string } | { type: 'map'; items: Item[] }
type Item = { start: string[]; key?: Tok | null; sep?: string[]; value?: Tok }
type Doc = { type: 'document'; offset: number; start: string[]; value?: Tok; end?: string[] }
type Path = readonly ['key' | 'value', number][]
function at(cst: Doc | Item, path: Path): Item | undefined {
  let item: Item = cst
  for (const [field, index] of path) {
    const tok = item?.[field]
    if (tok && 'items' in tok) item = tok.items[index]
    else return undefined
  }
  return item
}
function show(i: Item | undefined) { const v = i?.value; console.log(v ? (v.type === 'scalar' ? v.source : 'map') : 'none') }
const d: Doc = { type: 'document', offset: 0, start: [], value: { type: 'map', items: [
  { start: [], key: { type: 'scalar', source: 'a' }, value: { type: 'scalar', source: '1' } },
  { start: [], key: { type: 'map', items: [{ start: [], value: { type: 'scalar', source: 'kk' } }] }, value: { type: 'map', items: [{ start: [], value: { type: 'scalar', source: 'x' } }] } },
] } }
show(at(d, [['value', 0]])); show(at(d, [['value', 1], ['value', 0]])); show(at(d, [['value', 1], ['key', 0]])); show(at(d, [['value', 0], ['key', 0]]))
const it: Item = { start: [], value: { type: 'scalar', source: 'solo' } }
show(at(it, []))

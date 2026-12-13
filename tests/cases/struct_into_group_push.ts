// top.items.push({ start }): top is a union of several collection kinds, and items is an array of the same union group (AnyItem makes block-seq elements merge into the same group as block-map elements),
// the literal is first built as a plain struct with { start, explicitKey? }, then put into the group: pick the member kind that can hold it and write tag_ as that (yaml's parser line 372, see codegen/grpcopy.rs).
type Tok = { type: string; source: string }
type BlockMap = { type: 'block-map'; items: Array<{ start: Tok[]; explicitKey?: true; key?: never; sep?: never; value?: never } | { start: Tok[]; explicitKey?: true; key: Tok | null; sep: Tok[]; value?: Tok }> }
type BlockSeq = { type: 'block-seq'; items: Array<{ start: Tok[]; key?: never; sep?: never; value?: Tok }> }
type Doc = { type: 'document'; end?: Tok[] }
type AnyItem = BlockMap['items'][number] | BlockSeq['items'][number]
function starts(it: AnyItem) { return it.start.length + ('key' in it ? 1 : 0) }
function close(top: BlockMap | BlockSeq | Doc, start: Tok[]) {
  if (top.type === 'document') top.end = start
  else top.items.push({ start })
}
const m: BlockMap = { type: 'block-map', items: [{ start: [], key: null, sep: [] }] }
const s: BlockSeq = { type: 'block-seq', items: [] }
const d: Doc = { type: 'document' }
const st = [{ type: 'comment', source: '#x' }]
close(m, st); close(s, st); close(d, st)
console.log(starts(m.items[0]), starts(m.items[1]), starts(s.items[0]))
console.log(m.items.length, 'key' in m.items[1], m.items[1].start[0].source, s.items.length, s.items[0].start.length, d.end?.length)

// yaml's CST: block-map elements (a union of two kinds of objects, one group) are stored into the Token | CollectionItem group (another group).
// (resolve-block-map's `pair.srcToken = collItem`). The tag_ numbers of the two groups are each their own, and copying would lose identity: merge them into one group.
interface SourceToken { type: 'space' | 'comment'; offset: number; source: string }
interface Scalar { type: 'scalar'; offset: number; source: string }
type CollectionItem = { start: SourceToken[]; key?: Token | null; sep?: SourceToken[]; value?: Token }
interface BlockMap {
  type: 'block-map'
  offset: number
  items: Array<
    | { start: SourceToken[]; explicitKey?: true; key?: never; sep?: never; value?: never }
    | { start: SourceToken[]; explicitKey?: true; key: Token | null; sep: SourceToken[]; value?: Token }
  >
}
interface FlowCollection { type: 'flow-collection'; offset: number; items: CollectionItem[] }
type Token = SourceToken | Scalar | BlockMap | FlowCollection

class Pair {
  key: string
  srcToken?: CollectionItem
  constructor(key: string) {
    this.key = key
  }
}

function src(t: Token | null | undefined): string {
  if (!t) return String(t)
  if (t.type === 'block-map' || t.type === 'flow-collection') return t.type + '[' + t.items.length + ']'
  return t.source
}

function resolveMap(bm: BlockMap): Pair[] {
  const out: Pair[] = []
  for (const collItem of bm.items) {
    const { start, key, sep, value } = collItem
    const p = new Pair(src(key) + '=' + src(value) + '/' + start.length + '/' + (sep ? sep.length : '-'))
    p.srcToken = collItem
    out.push(p)
  }
  return out
}

const sp: SourceToken = { type: 'space', offset: 0, source: ' ' }
const k: Scalar = { type: 'scalar', offset: 1, source: 'a' }
const v: Scalar = { type: 'scalar', offset: 3, source: '1' }
const fc: FlowCollection = { type: 'flow-collection', offset: 5, items: [{ start: [], value: v }] }
const bm: BlockMap = { type: 'block-map', offset: 0, items: [{ start: [sp], key: k, sep: [sp], value: v }, { start: [], explicitKey: true }, { start: [], key: null, sep: [], value: fc }] }
const pairs = resolveMap(bm)
for (const p of pairs) console.log(p.key, p.srcToken === undefined)
// The same object: changed through srcToken, the original element also sees it.
const it = pairs[0].srcToken!
it.value = k
console.log(src(bm.items[0].value), bm.items[0] === it, src(fc.items[0].value))
function visit(item: CollectionItem, depth: number): number {
  let n = 1
  for (const field of ['key', 'value'] as const) {
    const token = item[field]
    if (token && 'items' in token) for (let i = 0; i < token.items.length; ++i) n += visit(token.items[i], depth + 1)
  }
  return n
}
console.log(visit({ start: [], value: bm }, 0))
// Token | CollectionItem written together (yaml's cst-visit / parser's stack): CollectionItem and the various tokens are in the same group.
function kind(x: Token | CollectionItem): string {
  return 'type' in x ? x.type : 'item'
}
console.log(kind(bm), kind(pairs[2].srcToken!), kind(sp))

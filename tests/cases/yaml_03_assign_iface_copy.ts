// yaml's findScalarTagByName: `Object.assign({}, kt, { default: false, test: undefined })`, where kt is an interface value (created from an object literal).
interface ScalarTag {
  tag: string
  collection?: never
  default?: boolean | 'key'
  test?: RegExp
  format?: string
  resolve(str: string): unknown
  stringify?: (v: unknown) => string
}
interface CollectionTag {
  tag: string
  default?: boolean
  collection: 'map' | 'seq'
  test?: never
}
const intTag: ScalarTag = {
  tag: 'tag:int',
  default: true,
  test: /^[0-9]+$/,
  resolve: s => parseInt(s, 10),
  stringify: v => 'i' + String(v)
}
const boolTag: ScalarTag = {
  tag: 'tag:bool',
  default: true,
  test: /^(true|false)$/,
  format: 'B',
  resolve(s) {
    return s === 'true'
  }
}
const seqTag: CollectionTag = { tag: 'tag:seq', collection: 'seq' }
const known: Record<string, ScalarTag> = { int: intTag, bool: boolTag }
const tags: Array<ScalarTag | CollectionTag> = [seqTag]

function find(name: string): ScalarTag | undefined {
  const kt: ScalarTag | undefined = known[name]
  if (kt && !kt.collection) {
    tags.push(Object.assign({}, kt, { default: false, test: undefined }))
    return kt
  }
  return undefined
}
const a = find('int')
const b = find('bool')
console.log(a === intTag, b === boolTag, tags.length)
for (const t of tags) {
  if (t.collection) console.log('coll', t.tag, t.collection)
  else console.log(t.tag, t.default, t.test === undefined, t.format, String(t.resolve('true')), t.stringify ? t.stringify(5) : '-')
}
console.log(intTag.default, String(intTag.test), tags[1] !== intTag)

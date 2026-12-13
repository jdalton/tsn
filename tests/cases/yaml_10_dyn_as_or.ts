// yaml's findScalarTagByTest: `(schema.tags.find(...) as ScalarTag) || schema[SCALAR]`.
// The array elements are dynamic values (a union of two interfaces); find returns undefined when not found; the || after the type assertion must catch it faithfully.
interface ScalarTag { tag: string; collection?: never; test?: RegExp; resolve(s: string): unknown }
interface CollTag { tag: string; collection: 'map' | 'seq'; test?: never; resolve(s: string): unknown }
const map: CollTag = { tag: 'map', collection: 'map', resolve: s => s }
const int: ScalarTag = { tag: 'int', test: /^[0-9]+$/, resolve: s => Number(s) }
const str: ScalarTag = { tag: 'str', resolve: s => s }
const tags: Array<ScalarTag | CollTag> = [map, int]
function pick(v: string): ScalarTag {
  const tag = (tags.find(t => t.test?.test(v)) as ScalarTag) || str
  return tag
}
for (const v of ['12', 'x']) {
  const t = pick(v)
  console.log(v, t.tag, String(t.resolve(v)))
}
const o = (tags.find(t => t.tag === 'none') as CollTag) ?? map
console.log(o.tag)

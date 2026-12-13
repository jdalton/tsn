// yaml's findScalarTagByTest: schema.tags is (CollectionTag | ScalarTag)[], the elements are inline objects (classes used through an interface),
// dynamically read tag.test (a regex field that some objects don't have) and then call .test(value).
interface ScalarTag { tag: string; collection?: never; default?: boolean | 'key'; test?: RegExp; resolve(s: string): unknown }
interface CollTag { tag: string; default?: boolean; collection: 'map' | 'seq'; test?: never; resolve(s: string): unknown }
const map: CollTag = { tag: 'map', collection: 'map', default: true, resolve: s => s }
const int: ScalarTag = { tag: 'int', default: true, test: /^[0-9]+$/, resolve: s => Number(s) }
const bool: ScalarTag = { tag: 'bool', default: 'key', test: /^(true|false)$/, resolve: s => s === 'true' }
const str: ScalarTag = { tag: 'str', default: true, resolve: s => s }
const tags: Array<ScalarTag | CollTag> = [map, int, bool, str]
for (const v of ['12', 'true', 'x'])
  for (const atKey of [false, true]) {
    const t = tags.find(tag => (tag.default === true || (atKey && tag.default === 'key')) && tag.test?.test(v))
    console.log(v, atKey, t ? t.tag : 'none', t ? String(t.resolve(v)) : '-')
  }

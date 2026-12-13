// yaml's createNode: `tagObj?.createNode ? tagObj.createNode(schema, value, ctx) : ...`, tagObj is
// CollectionTag | ScalarTag (a dynamic value), inside which is an object literal (`{ tag: 'map', createNode: (s, o, c) => ... }`), not a class instance.
// Dispatch by method name only recognizes class instances; the function stored on a literal cannot be called (it stops at "no such method on the object").
class Schema { name = 's' }
interface Ctx { depth: number }
interface CollTag { tag: string; collection: 'map' | 'seq'; createNode?: (schema: Schema, value: unknown, ctx: Ctx) => string }
interface ScalarTag { tag: string; test?: RegExp; createNode?: (schema: Schema, value: unknown, ctx: Ctx) => string; resolve(s: string): unknown }
const map: CollTag = { tag: 'map', collection: 'map', createNode: (s, v, c) => `map(${s.name},${JSON.stringify(v)},${c.depth})` }
const seq: CollTag = { tag: 'seq', collection: 'seq' }
const str: ScalarTag = { tag: 'str', resolve: s => s }
const withThis = { tag: 'this', collection: 'map' as const, n: 7, createNode(s: Schema, v: unknown, c: Ctx) { return `this:${s.name}` } }
const tags: (CollTag | ScalarTag)[] = [map, seq, str, withThis]
function create(t: CollTag | ScalarTag | undefined, v: unknown): string {
  const ctx: Ctx = { depth: 1 }
  return t?.createNode ? t.createNode(new Schema(), v, ctx) : `plain(${t?.tag})`
}
for (const t of tags) console.log(create(t, { a: [1, 2] }))
console.log(create(undefined, 1))

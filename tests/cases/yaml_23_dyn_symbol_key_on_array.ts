// yaml's isDocument / isMap: `!!node && typeof node === 'object' && node[NODE_TYPE] === DOC`, node is any,
// when stringifying a plain object, node can be an array (a field value). The array has no such symbol key, so JS reads undefined.
const NODE_TYPE = Symbol.for('yaml.node.type')
const DOC = Symbol.for('yaml.document')
class Doc { [NODE_TYPE] = DOC }
const isDocument = (node: any): boolean => !!node && typeof node === 'object' && node[NODE_TYPE] === DOC
const values: unknown[] = [[1, 2], ['a'], new Doc(), { a: 1 }, 'str', 3, null]
for (const v of values) console.log(isDocument(v))
const arr: any = [1, 2, 3]
console.log(arr[NODE_TYPE] === undefined, ('x' as any)[DOC])

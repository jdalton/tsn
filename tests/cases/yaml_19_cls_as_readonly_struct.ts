// yaml's stringifyString: `item: Scalar | StringifyScalar` (a dynamic value), `typeof item.value === 'string' ? (item as StringifyScalar) : ...`.
// Inside are class instances, but what is needed is a fixed-size object: no one in the program writes StringifyScalar's properties, its fields are all values, so reading it as a snapshot is indistinguishable from the original object.
interface StringifyScalar { value: string; comment?: string | null; type?: string }
class Scalar { value: unknown; type?: string; comment?: string | null; constructor(v: unknown) { this.value = v } }
function show(item: Scalar | StringifyScalar): string {
  const ss: StringifyScalar = typeof item.value === 'string' ? (item as StringifyScalar) : Object.assign({}, item, { value: String(item.value) })
  const { type } = item
  return `${ss.value}|${type ?? '-'}|${ss.comment ?? '-'}`
}
const a = new Scalar('x')
a.type = 'PLAIN'
const b = new Scalar(42)
b.comment = 'c'
console.log(show(a), show({ value: 'lit', type: 'Q' }))
console.log(show(b))

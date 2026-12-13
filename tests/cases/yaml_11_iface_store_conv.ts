// yaml's composeDoc: `doc.contents = composeNode(...)`, doc's type is an interface (ParsedDocument),
// On the runtime class (Document), contents is stored in a different representation (dynamic value): assigning through the interface must convert and store it according to the class.
interface YNode { kind: string }
class Scalar implements YNode { kind = 'scalar'; value: unknown; constructor(v: unknown) { this.value = v } }
interface ParsedDoc { contents: YNode | null; errors: string[] }
class Doc<T = unknown> {
  contents: T | null = null
  errors: string[] = []
}
class Other implements ParsedDoc { contents: YNode | null = null; errors: string[] = [] }
function fill(doc: ParsedDoc, v: unknown) {
  doc.contents = new Scalar(v)
  doc.errors = ['e' + String(v)]
}
const d = new Doc<YNode>()
const o = new Other()
const ds: ParsedDoc[] = [d as ParsedDoc, o]
ds.forEach((x, i) => fill(x, i + 1))
console.log((d.contents as unknown as Scalar).kind, String((d.contents as unknown as Scalar).value), d.errors.join())
console.log(o.contents?.kind, String((o.contents as unknown as Scalar).value), o.errors.join())
const n = (d.contents = new Scalar('z'))
console.log(n.kind, String(n.value))

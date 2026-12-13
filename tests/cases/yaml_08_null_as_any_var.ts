// yaml's parseDocument: `let doc: DocType = null as any`, in the loop `if (!doc) doc = x`.
// A variable declared as definitely having a value, but whose initial value is null: store it as-is (pointer value 1), test truthiness and compare with null faithfully; it has already been assigned before being used as an object.
interface Doc { name: string; size(): number }
class A implements Doc { name = "a"; size() { return 1 } }
class B implements Doc { name = "bb"; size() { return 2 } }
function pick(xs: Doc[]): Doc {
  let doc: Doc = null as any
  for (const x of xs) {
    if (!doc) doc = x
    else if (x.size() > doc.size()) doc = x
  }
  return doc
}
const d = pick([new A(), new B(), new A()])
console.log(d.name, d.size())
function first(xs: number[][]): number[] {
  let r: number[] = undefined as any
  for (const x of xs) if (r === undefined && x.length > 1) r = x
  return r ?? [-1]
}
console.log(first([[1], [2, 3], [4, 5]]).join(","), first([]).join(","))
let o: { a: number } | null = null as any
console.log(o === null, o?.a ?? "none")

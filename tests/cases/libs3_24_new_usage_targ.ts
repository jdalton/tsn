// const ix = new Index({ ... }) (class Index<T = any>, T can't be inferred from the constructor arguments): instantiated by the document type given in method calls (minisearch's new MiniSearch + addAll)
type Opts<T> = { fields: string[], extract?: (d: T, f: string) => any }
const extractField = (document: any, fieldName: string) => document[fieldName]
class Index<T = any> {
  private _docs: Map<number, string> = new Map()
  private _opts: Opts<T>
  private _n = 0
  constructor(options: Opts<T>) { this._opts = options }
  add(document: T): void {
    const ex = this._opts.extract ?? extractField
    const parts: string[] = []
    for (const f of this._opts.fields) parts.push(String(ex(document, f)))
    this._docs.set(this._n++, parts.join("|"))
  }
  addAll(documents: readonly T[]): void { for (const d of documents) this.add(d) }
  get size(): number { return this._docs.size }
  dump(): string[] { return [...this._docs.values()] }
}
const docs = [{ id: 1, title: "a" }, { id: 2, title: "b" }]
const ix = new Index({ fields: ["id", "title"] })
ix.addAll(docs)
ix.add({ id: 3, title: "c" })
console.log(ix.size, ix.dump().join(","))

// Inside a static method, this.load<T>(...) calls a generic static method (minisearch's loadJSON -> this.loadJS)
class Index<T = any> {
  docs: T[] = []
  static parse<T = any>(s: string): Index<T> { return this.build<T>(JSON.parse(s)) }
  static build<T = any>(xs: T[]): Index<T> { const i = new Index<T>(); i.docs = xs; return i }
}
const ix = Index.parse('[{"a":1},{"a":2}]')
console.log(ix.docs.length, JSON.stringify(ix.docs))

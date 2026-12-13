// fuse.js: the interface has `search(text: string)`, but the class's search has overloads, the implementation has one extra optional parameter, and the first parameter's representation differs
//(query: string | object). After interface dispatch was relaxed to allow "the implementation having extra optional parameters", it called the m_ function directly using the first overload's signature, which did not compile in C.
interface Searcher { search(text: string): string[] }
class Fuse {
  search(query: string): string[]
  search(query: string | { $and: string[] }, options?: { limit: number }): string[]
  search(query: string | { $and: string[] }, options?: { limit: number }): string[] {
    const q = typeof query === 'string' ? [query] : query.$and
    return q.slice(0, options?.limit ?? 9).map(x => x.toUpperCase())
  }
}
const lit: Searcher = { search: t => [t, t] }
const all: Searcher[] = [lit, new Fuse()]
for (const s of all) console.log(s.search('ab').join(','))
console.log(new Fuse().search({ $and: ['x', 'y', 'z'] }, { limit: 2 }).join(','))

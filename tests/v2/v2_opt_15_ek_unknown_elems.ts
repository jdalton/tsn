// Elements kinds: an array literal in a function reached only through interface dispatch (its parameter's values are
// unknown to the solve: an empty node is not "numbers only"). From cases/yaml_26_iface_overload_extra_param.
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

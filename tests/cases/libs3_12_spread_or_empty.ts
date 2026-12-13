// ...(a || {}) spread into a fixed-shape object
type P = { k: number }
type SO = { fuzzy?: number, bm25?: P }
type SOD = SO & { fuzzy: number, bm25: P, maxFuzzy: number }
const dflt = { fuzzy: 0, maxFuzzy: 6, bm25: { k: 1 } }
function mk(o: { searchOptions?: SO }): SOD {
  const r: SOD = { ...dflt, ...(o.searchOptions || {}) }
  return r
}
function mk2(o: { searchOptions?: SO }): SOD {
  return { ...dflt, ...(o.searchOptions ?? {}) }
}
const a = mk({}), b = mk({ searchOptions: { fuzzy: 0.2 } }), c = mk2({ searchOptions: { bm25: { k: 3 } } })
console.log(a.fuzzy, a.maxFuzzy, a.bm25.k, b.fuzzy, b.bm25.k, c.fuzzy, c.bm25.k)

type LowercaseCombinationOperator = 'or' | 'and' | 'and_not'
type CombinationOperator = LowercaseCombinationOperator | Uppercase<LowercaseCombinationOperator> | Capitalize<LowercaseCombinationOperator>
const OR: LowercaseCombinationOperator = 'or'
type BM25Params = { k: number, b: number, d: number }
type SearchOptions = {
  fields?: string[],
  boost?: { [fieldName: string]: number },
  weights?: { fuzzy: number, prefix: number },
  prefix?: boolean | ((term: string, index: number, terms: string[]) => boolean),
  fuzzy?: boolean | number | ((term: string, index: number, terms: string[]) => boolean | number),
  maxFuzzy?: number,
  combineWith?: CombinationOperator,
  bm25?: BM25Params,
}
type SearchOptionsWithDefaults = SearchOptions & {
  boost: { [fieldName: string]: number },
  weights: { fuzzy: number, prefix: number },
  prefix: boolean | ((term: string, index: number, terms: string[]) => boolean),
  fuzzy: boolean | number | ((term: string, index: number, terms: string[]) => boolean | number),
  maxFuzzy: number,
  combineWith: CombinationOperator
  bm25: BM25Params
}
const defaultBM25params: BM25Params = { k: 1.2, b: 0.7, d: 0.5 }
const defaultSearchOptions = {
  combineWith: OR,
  prefix: false,
  fuzzy: false,
  maxFuzzy: 6,
  boost: {},
  weights: { fuzzy: 0.45, prefix: 0.375 },
  bm25: defaultBM25params
}
type Options = { fields: string[], searchOptions?: SearchOptions }
type OWD = { fields: string[], searchOptions: SearchOptionsWithDefaults }
function mk(options: Options): OWD {
  return { ...options, searchOptions: { ...defaultSearchOptions, ...(options.searchOptions || {}) } }
}
const a = mk({ fields: ["x"] }), b = mk({ fields: [], searchOptions: { fuzzy: 0.2 } })
console.log(a.searchOptions.fuzzy, a.searchOptions.maxFuzzy, b.searchOptions.fuzzy, b.searchOptions.prefix, b.searchOptions.bm25.k)

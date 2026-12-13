// reduce's initial value is the result: the callback mutates it and finally returns it as-is, so it goes wherever the result goes.
// minimatch's levelOneOptimize: the [] in `reduce((set, part) => ..., [])` is built in the function containing the callback and returned out,
// placed in that function's region it becomes memory returned after use (previously this compiled to reading garbage).
function levelOneOptimize(globParts: string[][]): string[][] {
  return globParts.map(parts => {
    parts = parts.reduce((set: string[], part) => {
      const prev = set[set.length - 1]
      if (part === '**' && prev === '**') {
        return set
      }
      if (part === '..') {
        if (prev && prev !== '..' && prev !== '.' && prev !== '**') {
          set.pop()
          return set
        }
      }
      set.push(part)
      return set
    }, [])
    return parts.length === 0 ? [''] : parts
  })
}
console.log(JSON.stringify(levelOneOptimize([['a', '*', 'c'], ['x', '..', 'y'], ['**', '**', 'z'], []])))
const rows: number[][] = [[1, 2], [3]]
console.log(JSON.stringify(rows.map(r => r.reduce((acc: number[], x) => { acc.push(x * 2); return acc }, []))))

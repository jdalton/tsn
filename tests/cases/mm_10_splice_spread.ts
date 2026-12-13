// splice's inserted items include ...xs (minimatch's levelTwoFileOptimize: `parts.splice(dd - 1, 2, ...splin)`)
const parts: string[] = ['a', 'b', '..', 'c']
for (let i = 0; i < parts.length; i++) {
  if (parts[i] === '..') {
    const splin: string[] = ['.']
    parts.splice(i - 1, 2, ...splin)
    break
  }
}
console.log(JSON.stringify(parts))
const empty: string[] = []
const p2 = ['x', 'y', 'z']
p2.splice(1, 1, ...empty)
console.log(JSON.stringify(p2))
const p3 = ['x', 'y', 'z']
p3.splice(1, 2, ...['1', '2'], '3')
console.log(JSON.stringify(p3))

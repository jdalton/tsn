// Copied from the library directory; timing output moved from stdout to stderr so stdout is deterministic.
// 性能：大量模式 × 大量路径做匹配（minimatch 自带的 benchmark.js 的路子，但只用库自己的 API、不依赖 @isaacs/brace-expansion）
import { minimatch, braceExpand, makeRe, filter, match } from './src/index.ts'

const patterns = ['**/*.js', 'a/**/b', '*.js', 'src/**/*.ts', 'x/y/z/{1..200}.js', '!(*.test).js', 'a?c/*.md']
const files = braceExpand('x/y/z/{1..200}.js')
const paths: string[] = []
for (let i = 0; i < files.length; i++) {
  paths.push(files[i])
  paths.push('src/' + i + '/main.ts')
  paths.push('deep/' + i + '/dir/file.test.js')
  paths.push('f' + i + '.js')
  paths.push('g' + i + '.ts')
}

function bench(name: string, rounds: number, fn: () => number): void {
  const t0 = Date.now()
  let n = 0
  for (let i = 0; i < rounds; i++) n += fn()
  console.log(name, n)
  console.error(name, Date.now() - t0 + 'ms')
}

const start = Date.now()
bench('globstar', 3, () => {
  let c = 0
  for (let i = 0; i < paths.length; i++) if (minimatch(paths[i], '**/*.js')) c++
  return c
})
bench('multiseg', 3, () => {
  let c = 0
  for (let i = 0; i < paths.length; i++) if (minimatch(paths[i], 'src/**/*.ts')) c++
  return c
})
bench('noext', 3, () => {
  let c = 0
  for (let i = 0; i < paths.length; i++) if (minimatch(paths[i], '*.js')) c++
  return c
})
bench('braces', 1, () => {
  let c = 0
  for (let i = 0; i < paths.length; i++) if (minimatch(paths[i], 'x/y/z/{1..200}.js')) c++
  return c
})
bench('extglob', 3, () => {
  let c = 0
  for (let i = 0; i < paths.length; i++) if (minimatch(paths[i], '!(*.test).js')) c++
  return c
})
const res = patterns
const list = paths.map(p => p)
let hits = 0
const t2 = Date.now()
for (let r = 0; r < 3; r++) hits += match(list, '**/*.js').length
console.log('match-list', hits)
const f = filter('*.js')
let hits2 = 0
for (let r = 0; r < 3; r++) hits2 += list.filter(f).length
console.log('filter', hits2)
const re = makeRe('**/*.js')
let hits3 = 0
if (re !== false) {
  for (let r = 0; r < 3; r++) for (let i = 0; i < list.length; i++) if (re.test(list[i])) hits3++
}
console.log('makeRe-test', hits3)
console.log('extra', res.length, t2 >= 0 ? 1 : 0)
console.error('elapsed-ms', Date.now() - start)

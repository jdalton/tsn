// Copied from the library directory; timing output moved from stdout to stderr so stdout is deterministic.
import { match, compile, pathToRegexp } from './src/index.ts'

// 路由表：编译几种路径模式，再拿一批 URL 去匹配、用参数生成路径
const patterns = ['/user/:id', '/user/:id/posts/:post', '/files/*rest', '/a{/:b}/c', '/shop/:cat/:item{.:ext}', '/v1/:x/:y/:z']
const urls = ['/user/42', '/user/42/posts/7', '/files/a/b/c.txt', '/a/c', '/a/b/c', '/shop/toys/car.json', '/v1/p/q/r', '/nope', '/user/%E2%82%AC']
const t0 = Date.now()
let acc = 0
let last = ''
for (let r = 0; r < 1500; r++) {
  const fns = patterns.map((p) => match(p))
  for (let i = 0; i < 40; i++) {
    for (const u of urls) {
      for (const fn of fns) {
        const m = fn(u)
        if (m) {
          acc += Object.keys(m.params).length + m.path.length
        }
      }
    }
  }
  const toUser = compile<{ id: string; post: string }>('/user/:id/posts/:post')
  last = toUser({ id: String(r), post: 'p' + r })
  acc += last.length + pathToRegexp('/x/:y').keys.length
}
const t1 = Date.now()
console.log('acc', acc, last)
console.error('ms', t1 - t0)

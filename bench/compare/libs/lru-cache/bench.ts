// 混合 get/set 负载：容量 10000，键取自 0..29999（命中率约三分之一），70% get、30% set，共 400 万次操作。
// 键由确定的伪随机数产生；最后打印校验和（两边的输出要逐字节一致），时间在外面量。
import { LRUCache } from './src/index.ts'

const N = 4_000_000
const c = new LRUCache<number, number>({ max: 10000 })
const s = new LRUCache<string, string>({ max: 1000 })
let seed = 12345
const rnd = (): number => {
  seed ^= seed << 13
  seed ^= seed >>> 17
  seed ^= seed << 5
  seed >>>= 0
  return seed
}
let hits = 0
let misses = 0
let sum = 0
for (let i = 0; i < N; i++) {
  const r = rnd()
  const k = r % 30000
  if ((r >>> 20) % 10 < 7) {
    const v = c.get(k)
    if (v === undefined) misses++
    else {
      hits++
      sum = (sum + v) % 1000000007
    }
  } else {
    c.set(k, i)
  }
  if (i % 16 === 0) {
    const sk = 'k' + ((r >>> 8) % 3000)
    const sv = s.get(sk)
    if (sv === undefined) s.set(sk, 'v' + i)
    else sum = (sum + sv.length) % 1000000007
  }
}
console.log('hits', hits, 'misses', misses, 'sum', sum, 'size', c.size, s.size)

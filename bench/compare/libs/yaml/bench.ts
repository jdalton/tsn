// yaml 2.8.0 基准：真实的 pnpm-lock.yaml（lucide 仓库的，截到约 400KB）parse → stringify，再 parseDocument → toString。
// 用法：bench.ts [轮数=3] [文件=bench-input.yaml]（在本目录下跑）。stdout 只输出确定的校验结果（和 Node 逐字节比）；各阶段用时写到 stderr。
import { readFileSync } from 'node:fs'
import { parse, parseDocument, stringify } from './src/index.ts'

const ROUNDS = Number(process.argv[2] ?? '3')
const text = readFileSync(process.argv[3] ?? 'bench-input.yaml', 'utf8')

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h
}

let tParse = 0
let tStr = 0
let tDoc = 0
let out = ''
let out2 = ''
let keys = 0
for (let r = 0; r < ROUNDS; r++) {
  const t0 = Date.now()
  const obj = parse(text) as Record<string, unknown>
  const t1 = Date.now()
  out = stringify(obj)
  const t2 = Date.now()
  const doc = parseDocument(text)
  out2 = doc.toString()
  const t3 = Date.now()
  tParse += t1 - t0
  tStr += t2 - t1
  tDoc += t3 - t2
  keys = Object.keys(obj.packages as object).length
}
console.log('yaml bench', text.length, keys, out.length, hash(out), out2.length, hash(out2), out2 === text)
console.error(`parse ${tParse} ms, stringify ${tStr} ms, parseDocument+toString ${tDoc} ms (${ROUNDS} 轮)`)

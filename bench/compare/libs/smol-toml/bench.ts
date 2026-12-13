// Copied from the library directory; timing output moved from stdout to stderr so stdout is deterministic.
import { parse, stringify } from './src/index.ts'

// 解析一份中等大小的 TOML（表、表数组、内联表、数组、字符串转义、日期），再输出回去
let doc = 'title = "bench"\nversion = "1.2.3"\n\n'
for (let i = 0; i < 40; i++) {
  doc += `[[pkg]]\nname = "p${i}"\nver = ${i}.${i % 7}\nok = ${i % 2 === 0}\ntags = ["a", "b\\tc", "d${i}"]\ndeps = { x = ${i}, y = "z${i}" }\nwhen = 2021-07-${String(1 + (i % 28)).padStart(2, '0')}T12:00:00Z\n\n`
}
doc += '[server.http]\nhost = "localhost"\nports = [8000, 8001, 8002]\n'
const t0 = Date.now()
let acc = 0
let out = ''
for (let i = 0; i < 2000; i++) {
  const t: any = parse(doc)
  acc += t.pkg.length + t.pkg[i % 40].deps.x + t.server.http.ports[2]
  if (i % 4 === 0) {
    out = stringify(t)
    acc += out.length
  }
}
const t1 = Date.now()
console.log('acc', acc, out.length)
console.error('ms', t1 - t0)

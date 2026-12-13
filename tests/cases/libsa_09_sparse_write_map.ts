// Writes past the end leave holes (filled with undefined and recorded, like `arr.length = n`); map skips holes and keeps them (hono's
// RegExpRouter: `indexReplacementMap[++captureIndex] = …` from index 1, then `indexReplacementMap.map((i) => handlerData[i])`).
const m: number[] = []
let c = 0
m[++c] = 10
m[++c] = 20
m[5] = 50
const data = ['a', 'b', 'c', 'd', 'e', 'f']
let calls = 0
const r = m.map((i) => {
  calls++
  return data[i / 10]
})
console.log(m.length, r.length, calls, m[0], m[3], r[1], r[0], r[5], m.join(','))
console.log(r[0] === undefined, r[3] === undefined, r[2])
const k: string[] = []
k[2] = 'x'
console.log(k.length, k[0] === undefined, k[2])

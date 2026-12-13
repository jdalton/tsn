function merge(...objs: any[]): any {
  const all = objs.map((o) => o)
  return Object.assign({}, ...all)
}
const a = { x: 1, y: 'a' }
const b: any = { y: 'b', z: [1] }
const m = merge(a, b, null, { w: true })
console.log(JSON.stringify(m), Object.keys(m).join(','))
const t: any = { q: 0 }
Object.assign(t, { r: 1 })
console.log(JSON.stringify(t))

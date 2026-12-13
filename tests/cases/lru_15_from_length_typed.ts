// Array.from<T>({ length }) (T nullable) stored as T; the empty array in xs ?? [] built as the left array; xs?.fill(undefined) by xs's element type
const purge = Array.from<undefined | number>({ length: 3 })
purge[1] = 4
console.log(purge.length, purge[0], purge[1])
const t: (number | undefined)[] | undefined = purge
for (const x of t ?? []) console.log(x)
class Tm {
  ts?: (undefined | number)[]
  init() { this.ts = Array.from<undefined | number>({ length: 2 }); this.ts[0] = 5 }
  clear() { for (const t of this.ts ?? []) console.log('t', t); this.ts?.fill(undefined); console.log(this.ts?.[0]) }
}
const tm = new Tm()
tm.clear()
tm.init()
tm.clear()

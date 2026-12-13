class T { x = 1 }
class R {
  a?: Record<string, T> = { k: new T() }
  b?: Record<string, number[][]> = { k: [[1]] }
  c: string | null = 'c'
  d: number[] | null = [1]
  clear() {
    this.b = this.a = undefined
    this.d = this.c = null
  }
}
const r = new R()
console.log(r.a !== undefined, r.b !== undefined, r.c, r.d === null)
r.clear()
console.log(r.a === undefined, r.b === undefined, r.c, r.d === null)

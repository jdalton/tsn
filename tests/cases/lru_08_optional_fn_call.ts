type Disposer = (v: number, k: string, reason: string) => void
class C {
  #dispose?: Disposer
  #calc?: (v: number) => number
  log: string[] = []
  constructor(d?: Disposer, calc?: (v: number) => number) {
    this.#dispose = d
    this.#calc = calc
  }
  run(v: number) {
    this.#dispose?.(v, 'k', 'set')
    const r = this.#calc?.(v)
    if (this.#calc) console.log('calc', this.#calc(v + 1))
    return r
  }
}
const f = (x?: (a: number) => number) => x?.(2)
const seen: string[] = []
const a = new C((v, k, r) => seen.push(`${v}:${k}:${r}`), v => v * 10)
const b = new C()
console.log(a.run(1), b.run(2), seen.join(","), f(), f(z => z + 1))

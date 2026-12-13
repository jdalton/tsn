class T {
  #timers?: (undefined | number)[]
  #names?: string[]
  init() { this.#timers = [0, 5, undefined]; this.#names = ['a'] }
  probe(i: number) {
    if (this.#timers?.[i]) {
      console.log('has', this.#timers[i])
      this.#timers[i] = undefined
    }
    return `${this.#timers?.[i]} ${this.#names?.[0]}`
  }
}
const t = new T()
console.log(t.probe(1))
t.init()
console.log(t.probe(1), t.probe(0))
const ks = Array.from({ length: 3 }).fill(undefined) as (string | undefined)[]
ks[1] = 'x'
const vs = Array.from({ length: 2 }).fill(undefined) as (number | Promise<number> | undefined)[]
vs[0] = 4
console.log(ks.length, ks[0], ks[1], vs[0], vs[1])

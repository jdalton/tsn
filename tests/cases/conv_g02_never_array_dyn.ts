type Ctx = { n: number }
class S<T = unknown> {
  refiner: (value: T, context: Ctx) => unknown
  constructor(refiner?: (value: T, context: Ctx) => unknown) {
    if (refiner) { this.refiner = (v, c) => refiner(v, c) } else { this.refiner = () => [] }
  }
}
const s = new S<number>()
console.log(String(s.refiner(1, { n: 1 })))
const t = new S<number>((v, c) => v + c.n)
console.log(String(t.refiner(1, { n: 1 })))

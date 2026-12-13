// A captured variable later modified: it must be captured by reference (the method sees the value after the modification)
function make(): () => string {
  let n = 1
  const K = class {
    show(): number {
      return n
    }
  }
  const k = new K()
  n = 42
  const f = () => String(k.show())
  n = 43
  return f
}
const f = make()
console.log(f())
function counter() {
  let hits = 0
  const K = class {
    tap(): number {
      hits += 1
      return hits
    }
  }
  const k1 = new K()
  const k2 = new K()
  return { k1, k2, total: (): number => hits }
}
const c = counter()
c.k1.tap()
c.k2.tap()
c.k1.tap()
console.log(c.total())

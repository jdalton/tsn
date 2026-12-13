// Inheritance + capture: the subclass constructor and methods both use outer variables, and the parent is a plain class; then use this.xxx and static methods inside the class
class Store {
  items: string[] = []
  add(x: string): number {
    this.items.push(x)
    return this.items.length
  }
}
function wrap(label: string, limit: number) {
  const S = class extends Store {
    constructor() {
      super()
    }
    add(x: string): number {
      const n = super.add(x)
      if (n > limit) throw new Error(label + ':too many')
      return n
    }
    static limitOf(): number {
      return limit
    }
  }
  return S
}
const S = wrap('s', 2)
const s = new S()
console.log(s.add('a'), s.add('b'), S.limitOf(), s instanceof Store)
try {
  s.add('c')
} catch (e) {
  console.log('caught', (e as Error).message, e instanceof Error)
}

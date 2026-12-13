// this in a static method: the class on the left of the dot at the call site (yaml's YAMLMap.from: `const map = new this(schema)`).
class Coll {
  items: number[] = []
  name: string
  constructor(name?: string) { this.name = name ?? 'coll' }
  static from(xs: number[]): Coll {
    const c = new this('from')
    for (const x of xs) c.items.push(x)
    return c
  }
  static label = 'C'
  kind() { return 'coll' }
}
class Seq extends Coll {
  kind() { return 'seq' }
}
class Other extends Coll {
  static from(xs: number[]): Coll {
    const c = new this('other')
    c.items = xs.slice().reverse()
    return c
  }
  kind() { return 'other' }
}
class NoArg extends Coll {
  constructor() { super('noarg') }
}
const a = Coll.from([1, 2])
const b = Seq.from([3])
console.log(a.kind(), a.name, a.items.join(), b.kind(), b.name, b.items.join())
const ks: (typeof Coll)[] = [Coll, Seq, Other, NoArg]
for (const k of ks) {
  const c = k.from([7, 8])
  console.log(c.kind(), c.name, c.items.join())
}

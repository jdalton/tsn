class Box<T> {
  items: T[] = []
  meta: { n: number }
  label: string
  constructor(label: string, first: T) { this.label = label; this.items.push(first); this.meta = { n: 0 } }
  add(x: T): this { this.items.push(x); this.meta.n++; return this }
  get last(): T { return this.items[this.items.length - 1] }
  first(): T { return this.items[0] }
}
const a = new Box<number>('nums', 1).add(2).add(3)
const b = new Box<string>('strs', 'x').add('y')
const all: Box<unknown>[] = [a, b]
for (const x of all) console.log(x.label, x.items.length, x.meta.n, JSON.stringify(x.items))
console.log(a.first() + 10, b.first().toUpperCase(), a.last * 2, b.last)

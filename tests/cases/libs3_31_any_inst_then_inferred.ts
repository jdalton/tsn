// The same generic class first has a T = any instantiation, then an instantiation whose T is inferred from use: parameter x's type must not reuse the any from the earlier instantiation
class Box<T = any> {
  items: T[] = []
  add(x: T) { this.items.push(x) }
  addAll(xs: readonly T[]) { for (const x of xs) this.add(x) }
  static load<T = any>(n: number): Box<T> { const b = new Box<T>(); for (let i = 0; i < n; i++) b.add({ n: i } as T); return b }
}
const z = Box.load(2); console.log(JSON.stringify(z.items))
const a = new Box(); a.addAll([{ id: 1 }, { id: 2 }])
console.log(JSON.stringify(a.items))

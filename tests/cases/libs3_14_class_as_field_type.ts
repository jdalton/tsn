// A class instance used as a fields-only object type: the same object (later field changes are visible on both sides)
type Src<T> = { _items: T[], _prefix: string }
class Cursor<T> {
  set: Src<T>
  i = 0
  constructor(set: Src<T>) { this.set = set }
  next(): string { return this.set._prefix + String(this.set._items[this.i++]) }
}
class Store<T> {
  _items: T[] = []
  _prefix: string
  constructor(p: string) { this._prefix = p }
  cursor(): Cursor<T> { return new Cursor(this) }
}
const s = new Store<number>("#")
s._items.push(1, 2)
const c = s.cursor()
console.log(c.next())
s._prefix = "@"
console.log(c.next())
const lit = new Cursor<string>({ _items: ["x"], _prefix: "!" })
console.log(lit.next())

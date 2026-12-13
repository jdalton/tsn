export default class Box<T = any> {
  items: T[] = []
  add(x: T): this { this.items.push(x); return this }
  get size(): number { return this.items.length }
}

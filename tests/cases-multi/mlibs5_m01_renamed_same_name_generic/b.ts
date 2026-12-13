export class Box<T> {
  items: T[] = []
  add(x: T): this { this.items.push(x); return this }
  show(): string { return 'b:' + this.items.join('|') }
}

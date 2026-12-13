// A default-exported generic class, plus a same-named interface to supplement the signature (p-queue's `export default class PQueue<...>` + `export default interface PQueue<...>`)
export default class Box<T = number> {
  items: T[] = [];
  add(x: T): this { this.items.push(x); return this; }
  get size(): number { return this.items.length; }
}
export default interface Box<T = number> {
  extra?: string;
}

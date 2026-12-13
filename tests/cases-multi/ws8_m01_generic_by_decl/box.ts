// A default-exported generic class: its symbol is called "default".
export default class Box<T> {
  v: T;
  constructor(v: T) { this.v = v; }
  get(): T { return this.v; }
}

class Box<T> {
  v: T
  constructor(v: T) { this.v = v }
  show(): string { return 'a:' + String(this.v) }
}
export { Box as Crate }

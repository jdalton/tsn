// A method contains an object literal with a getter (not supported yet): this method is not generated, and the rest of the class works as usual
class Q<K> {
  #head = 0
  k?: K
  static expose<K>(c: Q<K>) {
    return { get head() { return c.#head }, k: c.k }
  }
  bump() { this.#head++; return this.#head }
}
const q = new Q<string>()
console.log(q.bump(), q.bump())

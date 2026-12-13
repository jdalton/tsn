// expect-error: error[TSN2036]: class Q member expose: get / set in object literals is not supported yet
class Q {
  #head = 0
  static expose(c: Q) {
    return { get head() { return c.#head } }
  }
}
console.log(Q.expose(new Q()).head)

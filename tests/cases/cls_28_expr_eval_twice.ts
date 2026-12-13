// The same class expression evaluated twice capturing different values: the two class values must each record their own environment
function factory(tag: string) {
  return class {
    show(): string {
      return tag
    }
    static describe(): string {
      return 'static:' + tag
    }
  }
}
const A = factory('a')
const B = factory('b')
console.log(new A().show(), new B().show(), A.describe(), B.describe())
console.log(new A() instanceof A, new A() instanceof B, A === B)
const a1 = new A()
const a2 = new A()
console.log(a1.show(), a2.show())

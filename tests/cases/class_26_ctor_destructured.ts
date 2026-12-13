// Destructured constructor parameter (yaml's `new Schema({ compat, customTags, … })`): in C the whole object comes in and is destructured at the start of the function body
interface Options {
  a: number
  b?: string
  c?: boolean
}
class Holder {
  a: number
  b: string
  c: boolean
  constructor({ a, b = "d", c }: Options) {
    this.a = a
    this.b = b
    this.c = c ?? false
  }
  show(): string {
    return this.a + ":" + this.b + ":" + this.c
  }
}
class Sub extends Holder {
  extra: number
  constructor(opts: Options, extra: number) {
    super(opts)
    this.extra = extra
  }
}
const one = new Holder({ a: 1 })
const two = new Holder({ a: 2, b: "x", c: true })
console.log(one.show(), two.show())
const three = new Sub({ a: 3, b: "y" }, 9)
console.log(three.show(), three.extra, three instanceof Holder)

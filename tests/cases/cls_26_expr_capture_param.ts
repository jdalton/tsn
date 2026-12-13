// Methods/constructors in a class expression capturing outer parameters (in minimatch's defaults(), `class Minimatch extends orig.Minimatch`)
class Base {
  tag: string
  constructor(tag: string) {
    this.tag = tag
  }
  show(): string {
    return 'base:' + this.tag
  }
}

function make(prefix: string, extra: number) {
  const K = class extends Base {
    constructor(tag: string) {
      super(prefix + tag)
    }
    show(): string {
      return 'K(' + extra + '):' + super.show()
    }
  }
  return new K('x')
}

const a = make('p-', 1)
console.log(a.show(), a instanceof Base, typeof a.tag)
const b = make('q-', 2)
console.log(b.show())

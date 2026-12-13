// Object.assign attaching properties to a function (minimatch's defaults() / minimatch.Xxx = ...): the properties include classes, class expressions, static methods,
// plus "a callable object passed again as its own type" (the recursive typeof mm type)
interface Opts {
  dot?: boolean
  nocase?: boolean
  debug?: boolean
}
const ext = (a: Opts, b: Opts = {}): Opts => Object.assign({}, a, b)

class Base {
  name: string
  opts: Opts
  constructor(name: string, options: Opts = {}) {
    this.name = name
    this.opts = options
  }
  static fromGlob(pattern: string, options: Opts = {}): Base {
    return new Base(pattern, options)
  }
  describe(): string {
    return this.name + (this.opts.dot ? '!' : '') + (this.opts.nocase ? '~' : '')
  }
}

type MM = ((p: string) => number) & {
  Base: typeof Base
  defaults: (o: Opts) => MM
}

const mm: MM = Object.assign((p: string) => p.length, {
  Base,
  defaults: (o: Opts) => mm,
})

const Sub = class Base extends mm.Base {
  describe(): string {
    return 'sub:' + super.describe()
  }
}

const d: MM = Object.assign((p: string) => p.length + (mm.defaults({}).Base ? 0 : 1), {
  Base: Sub as typeof Base,
  defaults: (o: Opts) => d,
})

console.log(d('abc'), d2('abc'))
function d2(p: string) {
  return mm(p) + 10
}
console.log(mm('abcd'), mm.defaults({})('ab'))
console.log(d.Base.fromGlob('x').describe())
console.log(d.Base.fromGlob('y', { nocase: true }).describe())
console.log(new d.Base('z').describe(), new d.Base('z', { nocase: true }).describe())
console.log(new Sub('s', { dot: true }).describe(), typeof Sub, Sub === mm.Base)
const viaConcat = Object.assign((p: string) => p.length, { tag: 'x', other: 2 })
console.log(viaConcat('hello'), viaConcat.tag, viaConcat.other)
const keysLen = Object.keys(ext({ dot: true })).length
console.log(keysLen, Object.keys(ext({}, { nocase: true, debug: true })).join(','))
console.log(JSON.stringify(ext({ dot: true }, { debug: true })))

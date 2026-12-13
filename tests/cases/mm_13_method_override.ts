// Assigning a method on an instance (minimatch's `if (options.debug) this.debug = (...args: any[]) => console.error(...args)`):
// The method has a function-value field in the struct; if the field has a value it is called, otherwise the class implementation is called
type Opts = { debug?: boolean }
class Job {
  name: string
  opts: Opts
  constructor(name: string, options: Opts = {}) {
    this.name = name
    this.opts = options
    if (options.debug) {
      this.debug = (...args: any[]) => console.log('[dbg]', ...args)
    }
  }
  debug(..._: any[]) {}
  run(n: number): number {
    this.debug('run', this.name, n)
    return n * 2
  }
}
console.log(new Job('a').run(1))
const d = new Job('b', { debug: true })
console.log(d.run(2), d.run(3))
const plain = new Job('c')
console.log(plain.run(4))

class A {
  f: (a: string, b?: number, c?: string) => string = (a, ...rest) => a + '|' + rest[0] + '|' + rest[1]
}
const x = new A()
console.log(x.f('x', 1, 'y'))
console.log(x.f('x', 2))
console.log(x.f('x'))
console.log(x.f('x', undefined, 'z'))
const g: (a: string, b?: number) => string = (a, ...rest) => a + rest[0]
console.log(g('q'), g('q', 3))
// the rest spread as the last argument into a method with fixed parameters (hono's Context.newResponse)
interface NR { (d: string, s?: number, h?: string): string; (d: string, init?: { s: number }): string }
class C {
  #make(d: string, s?: number | { s: number }, h?: string): string {
    return d + ':' + (typeof s === 'number' ? s : s ? s.s : 'none') + ':' + (h ?? '-')
  }
  nr: NR = (...args) => this.#make(...(args as Parameters<NR>))
}
const c = new C()
console.log(c.nr('a'), c.nr('b', 2), c.nr('c', 3, 'h'), c.nr('d', { s: 4 }))

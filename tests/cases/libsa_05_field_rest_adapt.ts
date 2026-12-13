// A written-out function with ...rest stored into a field whose type has no rest (hono's HonoBase: `this.use = (arg1, ...handlers) => …`
// and `this[method] = (args1, ...args) => …` for an overloaded handler interface with fixed-arity overloads).
type F = (x: number) => number
interface Use {
  (h1: F): Box
  (path: string, h1: F): Box
  (path: string, h1: F, h2: F): Box
  (h1: F, h2: F, h3: F): Box
}
class Box {
  log: string[] = []
  use: Use
  get!: Use
  post!: Use
  constructor() {
    this.use = (a: string | F, ...hs: F[]) => {
      if (typeof a === 'string') this.log.push('use ' + a)
      else hs.unshift(a)
      this.log.push('n=' + hs.length + ' ' + hs.map((h) => h(1)).join(','))
      return this
    }
    ;(['get', 'post'] as const).forEach((m) => {
      this[m] = (a: string | F, ...hs: F[]) => {
        if (typeof a === 'string') this.log.push(m + ' ' + a)
        else hs.unshift(a)
        this.log.push('n=' + hs.length + ' ' + hs.map((h) => h(2)).join(','))
        return this
      }
    })
  }
}
const b = new Box()
b.use('/x', (x) => x + 1, (x) => x * 10)
b.use((x) => x - 1)
b.get('/g', (x) => x * x)
b.post((x) => x + 100, (x) => x + 200, (x) => x + 300)
console.log(b.log.join('\n'))

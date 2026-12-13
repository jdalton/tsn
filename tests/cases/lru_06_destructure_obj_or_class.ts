interface Base { max?: number; ttl?: number; name?: string }
interface MaxLimit extends Base { max: number }
interface TTLLimit extends Base { ttl: number; ttlAutopurge: boolean }
type Options = MaxLimit | TTLLimit
class Cache {
  readonly #max: number
  ttl: number
  name: string
  constructor(options: Options | Cache) {
    const { max = 0, ttl = 0, name = 'x' } = options
    this.#max = max
    this.ttl = ttl
    this.name = name
  }
  get max() { return this.#max }
}
const a = new Cache({ max: 3 })
const b = new Cache({ ttl: 10, ttlAutopurge: true, name: 'b' })
const c = new Cache(b)
console.log(a.max, a.ttl, a.name, b.max, b.ttl, b.name, c.max, c.ttl, c.name)

// A declared field whose type is a class instance (yaml's `declare schema: Schema`, assigned only in the constructor): it must take space
class Sch { name = 'core' }
class Doc<T = number> {
  declare schema: Sch
  declare tags: string[]
  contents: T | null = null
  constructor(c: T) { this.contents = c; this.schema = new Sch(); this.tags = ['a'] }
}
const a = new Doc(1)
const b = new Doc('s')
const x: Doc<unknown>[] = [a as Doc<unknown>, b as Doc<unknown>]
b.schema.name = 'json'
console.log(a.schema.name, x[1].schema.name, x[0].tags.length)

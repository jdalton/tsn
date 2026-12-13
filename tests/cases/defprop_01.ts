// Object.defineProperty: in a constructor, define non-enumerable data properties and setter-only (throw) properties on this; define writable keys on a dictionary
class Schema0 { name = 'core' }
class NodeBase { tag?: string; range?: number[] }
class Coll extends NodeBase {
  declare schema: Schema0 | undefined
  items: number[] = []
  constructor(schema?: Schema0) {
    super()
    Object.defineProperty(this, 'schema', { value: schema, configurable: true, enumerable: false, writable: true })
  }
}
class Alias extends NodeBase {
  source: string
  constructor(source: string) {
    super()
    this.source = source
    Object.defineProperty(this, 'tag', {
      set() {
        throw new Error('Alias nodes cannot have tags')
      }
    })
  }
}
const c = new Coll(new Schema0())
c.items.push(1)
c.tag = 'tag:x'
console.log(JSON.stringify(c), c.schema?.name)
const a = new Alias('a1')
console.log(JSON.stringify(a), a.tag)
const nodes: NodeBase[] = [c, a]
for (const n of nodes) {
  try {
    n.tag = '!t'
    console.log('set ok', n.tag)
  } catch (e) {
    console.log('caught', (e as Error).message)
  }
}
const m: Record<string, unknown> = { x: 1, y: 2 }
if ('x' in m) Object.defineProperty(m, 'x', { value: 9, writable: true, enumerable: true, configurable: true })
console.log(JSON.stringify(m))

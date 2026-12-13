// lru-cache's `this.#fetchMethod?.(k, v, fetchOpts)`: fetchOpts is `{ signal, options, context }`,
// the parameter wants another object type, whose options field is yet another options type (with fewer fields).
// For the outer pair to share one struct, the inner pair must first share one.
interface CallOpts {
  ttl?: number
  size?: number
  stale?: boolean
  tag?: string
}
interface InnerOpts {
  ttl?: number
  size?: number
  stale?: boolean
}
interface HandlerArg<C> {
  name: string
  options: InnerOpts
  context: C
}
type Handler<C> = (key: string, arg: HandlerArg<C>) => number

class Box<C> {
  #handler?: Handler<C>
  #seen: HandlerArg<C>[] = []
  constructor(h?: Handler<C>) {
    this.#handler = h
  }
  #store(key: string, o: CallOpts): void {
    console.log("store", key, o.ttl, o.size, o.stale, o.tag)
  }
  run(key: string, options: CallOpts, context: C): number {
    const arg = {
      name: key + "!",
      options,
      context,
    }
    const done = (v: number): number => {
      // The same options object: changes here are visible to the handler function
      arg.options.size = v
      this.#store(key, arg.options)
      return v
    }
    const r = this.#handler?.(key, arg)
    if (r === undefined) return done(-1)
    return done(r)
  }
}

const seen: InnerOpts[] = []
let last: HandlerArg<{ id: number }> | undefined
const b = new Box<{ id: number }>((key, arg) => {
  // Compared by identity: such an object must not be copied before being passed in
  console.log("same as last:", last === arg)
  last = arg
  seen.push(arg.options)
  arg.options.ttl = (arg.options.ttl ?? 0) + 1
  console.log("handler", key, arg.name, arg.options.ttl, arg.options.stale, arg.context.id)
  return key.length
})
const o: CallOpts = { ttl: 10, stale: true, tag: "t" }
console.log(b.run("abc", o, { id: 7 }))
console.log(o.ttl, o.size, o.stale, o.tag)
console.log(seen[0].ttl, seen[0].size, seen.length)
console.log(b.run("de", o, { id: 8 }), seen[0] === seen[1], last !== undefined && last.options === seen[1])
const nb = new Box<number>()
console.log(nb.run("q", { tag: "none" }, 1))

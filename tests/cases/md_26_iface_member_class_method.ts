// An interface with a function-typed member `resume: () => string` read through the interface, while an unrelated class has a
// method of the same name returning `this` (node:stream's Readable.resume next to mdast-util-from-markdown's CompileContext.resume):
// the class's method must not be taken as that member (it was: a method-value shell returning the class pointer as a string, invalid C).
interface Ctx {
  resume: () => string
  buffer: () => void
}
class Strm {
  n = 0
  resume(): this {
    this.n++
    return this
  }
  buffer(): void {}
}
function make(): Ctx {
  let s = ''
  return { resume: () => s + '!', buffer: () => { s += 'b' } }
}
const ctxs: Ctx[] = [make()]
const st = new Strm().resume().resume()
for (const c of ctxs) {
  const f = c.resume
  c.buffer()
  console.log(f(), st.n)
}

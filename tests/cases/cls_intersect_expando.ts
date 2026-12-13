// new Error(…) as Error & { source: unknown }, then error.source = x (yaml's anchors.ts line 76):
// The intersection of a class and an object type is represented as that class, with the extra fields in a side table looked up by object identity (like Error's cause)
function fail(source: unknown): never {
  const error = new Error('Failed to resolve ' + String(source)) as Error & { source: unknown }
  error.source = source
  throw error
}
class Box { v: number; constructor(v: number) { this.v = v } }
for (const s of [1, 'two', new Box(3)]) {
  try {
    fail(s)
  } catch (e) {
    const err = e as Error & { source: unknown }
    const src = err.source
    console.log(err.message, typeof src, src instanceof Box ? (src as Box).v : src)
  }
}
const b = new Box(5) as Box & { tag?: string }
console.log(b.tag, b.v)
b.tag = 'x'
console.log(b.tag, b.v)

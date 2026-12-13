interface Router { match(p: string): string }
class Inner implements Router { match(p: string): string { return 'inner:' + p } }
class Smart implements Router {
  calls = 0
  match(p: string): string {
    this.calls++
    const r = new Inner()
    this.match = r.match.bind(r)
    return 'first:' + p
  }
}
class Other implements Router { match(p: string): string { return 'other:' + p } }
const rs: Router[] = [new Smart(), new Other()]
for (const r of rs) {
  console.log(r.match('a'))
  console.log(r.match('b'))
}
// the same in a generic class (hono's SmartRouter<T>); the method has its own name: a same-named method of an unrelated generic
// class in another interface's dispatcher is a separate master bug (docs/bugs.md)
interface GR<T> { route(p: string): T[] }
class GInner<T> implements GR<T> { v: T; constructor(v: T) { this.v = v } route(p: string): T[] { return [this.v, this.v] } }
class GSmart<T> implements GR<T> {
  v: T
  constructor(v: T) { this.v = v }
  route(p: string): T[] {
    const r = new GInner<T>(this.v)
    this.route = r.route.bind(r)
    return [this.v]
  }
}
const gs: GR<number>[] = [new GSmart(1), new GInner(2)]
for (const g of gs) console.log(g.route('a').length, g.route('b').length)

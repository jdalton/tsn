// yaml's YAMLOMap: `add: typeof YAMLMap.prototype.add = YAMLMap.prototype.add.bind(this)`, borrowing a method from an unrelated class.
// tsn does not support this yet (it stops explicitly when called); programs that don't call it still compile and run as usual.
class Seq { items: unknown[] = []; push(x: unknown) { this.items.push(x) } }
class Map2 {
  items: string[] = []
  add(k: string) { this.items.push(k); return this.items.length }
}
class OMap extends Seq {
  tag = 'omap'
  add: typeof Map2.prototype.add = Map2.prototype.add.bind(this)
}
const o = new OMap()
o.push(1)
o.push('x')
console.log(o.tag, o.items.length, typeof o.add)

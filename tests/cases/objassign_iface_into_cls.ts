// Object.assign(new YAMLOMap(), pairs): the source is an interface value (interfaces like YAMLSeq.Parsed that inherit classes, with several classes implementing them, dispatched by member name),
// copies its data properties: declared fields never assigned a value (undefined) are not copied, other fields are copied as-is; the tag set in the constructor is not overwritten by a source with no value (yaml's omap.ts line 79)
class NodeBase { declare tag?: string; declare comment?: string | null; range: number[] | null = null }
class Seq extends NodeBase { items: unknown[] = []; declare flow?: boolean; get size() { return this.items.length } add(x: unknown) { this.items.push(x) } }
class Seq2 extends Seq { add(x: unknown) { this.items.push(x, x) } }
interface Parsed extends Seq { range: number[] }
class OMap extends Seq { static tag = 'omap'; constructor() { super(); this.tag = OMap.tag } }
function mk(which: number): Parsed {
  const s = which ? new Seq() : new Seq2()
  s.items.push(which, 'x')
  s.range = [1, 2]
  if (which === 2) { s.tag = 'given'; s.flow = true; s.comment = null }
  return s as Parsed
}
for (const w of [0, 1, 2]) {
  const o = Object.assign(new OMap(), mk(w))
  console.log(o instanceof OMap, o.tag, o.flow, o.comment, o.items.length, JSON.stringify(o.range), o.size)
}

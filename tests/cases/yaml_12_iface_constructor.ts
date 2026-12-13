// yaml's resolveCollection: `const Coll = coll.constructor as typeof YAMLMap | typeof YAMLSeq`,
// coll's type is an interface that extends a class (YAMLMap.Parsed | YAMLSeq.Parsed, whose representation is an interface value); read the static field Coll.tagName.
class Collection { tag?: string; range: number[] = []; size() { return this.range.length } }
class YMap extends Collection { static tagName = 'tag:map'; kind = 'map' }
class YSeq extends Collection { static tagName = 'tag:seq'; kind = 'seq' }
class YSet extends YMap { static tagName = 'tag:set' }
interface Parsed extends Collection { kind: string }
function make(k: number): Parsed {
  return k === 0 ? new YMap() : k === 1 ? new YSeq() : new YSet()
}
for (const k of [0, 1, 2]) {
  const coll = make(k)
  const Coll = coll.constructor as typeof YMap | typeof YSeq
  coll.tag = Coll.tagName
  console.log(k, coll.tag, Coll === YMap, Coll === YSet)
}

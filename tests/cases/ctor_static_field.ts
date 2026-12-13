class Coll { items: number[] = []; static tagName = 'tag:coll' }
class YMap extends Coll { static tagName = 'tag:map' }
class YSeq extends Coll { static tagName = 'tag:seq' }
class YSet extends YMap {}
function tagOf(c: Coll) {
  const C = c.constructor as typeof YMap | typeof YSeq
  return C.tagName
}
console.log(tagOf(new YMap()), tagOf(new YSeq()), tagOf(new YSet()), tagOf(new Coll()))

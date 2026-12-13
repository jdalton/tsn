// yaml's createNode: `typeof tagObj?.nodeClass?.from === 'function' ? tagObj.nodeClass.from(...) : new Scalar(value)`,
// tagObj is a dynamic value, and the scalar tag has no nodeClass (undefined): ?. must first check whether it is empty and cannot directly treat it as a class value to look up a static method.
class Coll { static from(v: unknown) { return 'coll:' + JSON.stringify(v) } }
class Seq extends Coll { static from(v: unknown) { return 'seq:' + JSON.stringify(v) } }
class Plain { }
interface CollTag { tag: string; nodeClass?: typeof Coll; createNode?: (v: unknown) => string }
interface ScalarTag { tag: string; nodeClass?: never; test?: RegExp }
const map: CollTag = { tag: 'map', nodeClass: Coll }
const seq: CollTag = { tag: 'seq', nodeClass: Seq }
const str: ScalarTag = { tag: 'str', test: /x/ }
const tags: (CollTag | ScalarTag | undefined)[] = [map, seq, str, undefined]
for (const t of tags) {
  const s = typeof t?.nodeClass?.from === 'function' ? t.nodeClass.from([1]) : `scalar(${t?.tag})`
  console.log(s, typeof t?.nodeClass)
}
console.log(typeof Plain)

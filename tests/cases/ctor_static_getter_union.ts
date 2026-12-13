// Reading a static getter on a class value that comes from .constructor of a union of several classes' instances (see codegen/unionctor.rs, ictor.rs)
class NodeBase { tag?: string }
class Collection extends NodeBase { items: unknown[] = [] }
class YMap<K = unknown, V = unknown> extends Collection { static get tagName(): string { return 'tag:map' } m?: K; v?: V }
class YSeq<T = unknown> extends Collection { static get tagName(): 'tag:seq' { return 'tag:seq' } t?: T }
class YSet extends YMap { static get tagName(): string { return 'tag:set' } }
function mk(k: number): YMap | YSeq { return k === 2 ? new YSet() : k ? new YMap() : new YSeq() }
function rc(k: number, tagName: string | null): string {
  const coll = mk(k)
  const Coll = coll.constructor as typeof YMap | typeof YSeq
  if (tagName === '!' || tagName === Coll.tagName) return Coll.tagName
  return tagName ?? 'none'
}
console.log(rc(1, '!'), rc(0, '!'), rc(2, '!'), rc(0, 'tag:seq'), rc(1, 'x'), rc(2, null))

// A function type whose return value contains itself (yaml cst-visit's Visitor): the union is already a dynamic value, and the member that loops back is boxed as a dynamic value (see codegen/recvisit.rs)
const BREAK = Symbol('break')
const SKIP = Symbol('skip')
type Item = { name: string; kids?: Item[] }
type Visitor = (item: Item, depth: number) => number | symbol | Visitor | void
function walk(item: Item, depth: number, visitor: Visitor): symbol | void {
  let ctrl = visitor(item, depth)
  if (typeof ctrl === 'symbol') return ctrl === SKIP ? undefined : ctrl
  if (typeof ctrl === 'function') ctrl = ctrl(item, -depth)
  if (typeof ctrl === 'number') console.log('num', ctrl)
  for (const k of item.kids ?? []) {
    const r = walk(k, depth + 1, visitor)
    if (r === BREAK) return BREAK
  }
}
const tree: Item = { name: 'a', kids: [{ name: 'b', kids: [{ name: 'c' }] }, { name: 'skip', kids: [{ name: 'hidden' }] }, { name: 'd' }, { name: 'stop' }, { name: 'e' }] }
walk(tree, 0, (it, d) => {
  console.log(' '.repeat(d) + it.name)
  if (it.name === 'skip') return SKIP
  if (it.name === 'stop') return BREAK
  if (it.name === 'b') return (i2: Item, d2: number) => { console.log('inner', i2.name, d2); return 7 }
})

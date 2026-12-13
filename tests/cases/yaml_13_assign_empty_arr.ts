// yaml's Parser.flowCollection: `Object.assign(it, { key: fs, sep: [] })`, then `it.sep.push(tok)`.
// it's field sep is stored as a dynamic value (it is merged with sep of other shapes); the `[]` in the literal must be created with it.sep's type (Tok[]),
// otherwise what is read out is a decoded copy, and the things pushed in are lost.
interface Tok { type: string; offset: number }
interface Item { start: Tok[]; key?: Tok | null; sep?: Tok[]; value?: Tok }
interface Other { kind: 'other'; sep: string; start: Tok[] }
function show(x: Item | Other) {
  if ('kind' in x) return 'other ' + x.sep
  return (x.key ? x.key.offset : '-') + ' [' + (x.sep ?? []).map(t => t.type + t.offset).join(',') + ']'
}
function step(items: Item[], t: Tok) {
  const it = items[items.length - 1]
  if (t.type === 'comma') {
    items.push({ start: [t] })
  } else if (t.type === 'colon') {
    if (it.sep) it.sep.push(t)
    else Object.assign(it, { key: null, sep: [t] })
  } else if (!it || it.value) {
    items.push({ start: [], key: t, sep: [] })
  } else if (it.sep) {
    it.value = t
  } else {
    Object.assign(it, { key: t, sep: [] })
  }
}
const items: Item[] = []
let off = 0
for (const ty of ['s', 'colon', 's', 'comma', 's', 'colon', 'colon', 's', 'comma', 'colon', 's']) step(items, { type: ty, offset: off++ })
const all: (Item | Other)[] = [...items, { kind: 'other', sep: '|', start: [] }]
for (const x of all) console.log(show(x))
// yaml's Parser.pop: the element is a union (one without sep / one with sep), `if (it.sep) ... else Object.assign(it, { key, sep: [] })`
// At the else branch, it narrows to the `sep?: never` kind: look up sep's array type from the variable's declared type.
type BItem = { start: Tok[]; key?: never; sep?: never; value?: never } | { start: Tok[]; key: Tok | null; sep: Tok[]; value?: Tok }
const bitems: BItem[] = [{ start: [] }]
function bstep(t: Tok) {
  const it = bitems[bitems.length - 1]
  if (it.value) bitems.push({ start: [], key: t, sep: [] })
  else if (it.sep) it.sep.push(t)
  else Object.assign(it, { key: t, sep: [] })
}
for (let i = 0; i < 4; i++) bstep({ type: 'b', offset: i })
const bshow: (BItem | Other)[] = [...bitems, { kind: 'other', sep: '-', start: [] }]
for (const x of bshow) console.log(show(x as Item | Other))

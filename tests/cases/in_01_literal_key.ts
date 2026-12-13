// 'key' in x, with a hard-coded string key: fixed-shape objects, unions of several object kinds, dynamic values, class instances (yaml's 'indent' in token, 'key' in pair)
interface Scalar { type: 'scalar'; offset: number; indent: number; source: string; end?: string[] }
interface Block { type: 'block'; offset: number; items: number[] }
interface Doc { type: 'doc'; offset: number; start: string[]; end?: string[] }
type Token = Scalar | Block | Doc
function info(t: Token): string {
  const indent = 'indent' in t ? t.indent : -1
  const end = 'end' in t ? (t.end ? t.end.length : 'undef') : 'none'
  return `${t.type} ${indent} ${end} ${'items' in t} ${'start' in t}`
}
const ts: Token[] = [
  { type: 'scalar', offset: 0, indent: 2, source: 'x' },
  { type: 'scalar', offset: 0, indent: 3, source: 'y', end: ['a'] },
  { type: 'block', offset: 1, items: [1] },
  { type: 'doc', offset: 2, start: [], end: ['q', 'r'] },
  { type: 'doc', offset: 2, start: [] }
]
for (const t of ts) console.log(info(t))
class Pair { key: unknown; value: unknown; constructor(k: unknown, v: unknown) { this.key = k; this.value = v } get size() { return 2 } m() { return 1 } }
class Sub extends Pair { extra = 1 }
function hasKey(x: unknown): boolean {
  return typeof x === 'object' && x !== null && 'key' in x
}
const xs: unknown[] = [new Pair(1, 2), { key: 1 }, { value: 2 }, [1], new Sub(0, 0)]
for (const x of xs) console.log(hasKey(x))
function probe(x: object) {
  return ['key', 'size', 'm', 'extra', 'nope', 'length', '0', 'toString'].map(k => k in x).join(',')
}
console.log(probe(new Pair(1, 2)))
console.log(probe(new Sub(1, 2)))
console.log(probe({ key: 1, nope: undefined }))
console.log(probe([5]))
const p: { a: number; b?: string } = { a: 1 }
console.log('a' in p, 'b' in p, 'c' in p)
p.b = 'x'
console.log('b' in p)

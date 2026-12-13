// Array.prototype.push.apply(a, b) is a.push(...b) (yaml's parser / composer; arrays of a subclass are put into a parent-class array and converted one by one), see codegen/arrapply.rs.
type Tok = { source: string }
type It = { start: Tok[]; sep?: Tok[]; end?: Tok[] }
const it: It = { start: [{ source: 'a' }], sep: [{ source: ':' }, { source: ' ' }] }
const n1 = Array.prototype.push.apply(it.start, it.sep!)
console.log(n1, it.start.map(t => t.source).join('|'))
const it2: It = { start: [] }
if (it2.sep) Array.prototype.push.apply(it2.start, it2.sep)
console.log(it2.start.length)
const errs: string[] = ['x']
Array.prototype.push.apply(errs, ['y', 'z'])
console.log(errs.join(','))
class YErr extends Error { code: string; constructor(code: string, m: string) { super(m); this.code = code } }
class PErr extends YErr { pos: number; constructor(p: number) { super('BAD', 'at ' + p); this.pos = p } }
const all: YErr[] = [new YErr('A', 'first')]
const pe: PErr[] = [new PErr(3), new PErr(9)]
console.log(Array.prototype.push.apply(all, pe), all.map(e => e.code + ':' + e.message).join(';'), all[2] instanceof PErr)

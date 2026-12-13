// Object.keys on an object with optional fields: only fields actually assigned a value (in Node, unassigned fields are not among the keys)
type Opts = { dot?: boolean; nocase?: boolean; nonegate?: boolean; nocomment?: boolean }
const n = (o: Opts) => Object.keys(o).length
console.log(n({}), n({ dot: true }), n({ dot: false, nocase: true }))
console.log(!Object.keys({}).length, !Object.keys({ dot: true }).length)
const q: Opts = { dot: true, nocomment: false }
console.log(Object.keys(q).join(','), Object.values(q).join(','))
for (const k of Object.keys(q) as (keyof Opts)[]) console.log(k, q[k])
console.log(Object.entries(q).length, Object.keys({ nocase: false }).join(','))
// Fields assigned only after creation: in Node, keys added later come last, and only the count (.length / emptiness test) is guaranteed
type Live = { dot?: boolean; nocase?: boolean }
const o: Live = {}
console.log(Object.keys(o).length)
o.nocase = true
console.log(Object.keys(o).length, !Object.keys(o).length)
o.dot = true
console.log(Object.keys(o).length)
console.log(Object.keys(o).length === 2)

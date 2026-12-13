// map.keys() / values() / entries() used as values: stored in a variable, .next() called, live (keys added along the way are also visited)
const m = new Map<string, number>([["a", 1], ["b", 2]])
const it = m.keys()
console.log(it.next().value)
m.set("c", 3)
m.delete("b")
for (const k of it) console.log("rest", k)
console.log(it.next().done)
const vs = m.values()
let s = 0
for (let r = vs.next(); !r.done; r = vs.next()) s += r.value
console.log("sum", s)
const [k0, v0] = m.entries().next().value!
console.log(k0, v0)
const es = m.entries()
es.next()
const second = es.next()
console.log(JSON.stringify(second.value), second.done)
const st = new Set<number>([5, 6])
const si = st.values()
console.log(si.next().value, si.next().value, si.next().done)
const se = st.entries().next().value!
console.log(se[0], se[1])
const mixed = new Map<number, string>([[1, "x"]])
const me = mixed.entries().next().value!
console.log(me[0] + 1, me[1].toUpperCase())

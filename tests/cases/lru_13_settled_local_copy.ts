// A finished local object (const o = { ...e }; o.start = ...; f(o)) copied into the parameter's type: the two copies will not diverge afterwards, so copying is fine
interface SetOpts { ttl?: number; start?: number; status?: { n: number } }
interface Entry { value: number; ttl?: number; start?: number }
const seen: SetOpts[] = []
function set(v: number, o: SetOpts = {}) {
  seen.push(o)
  if (o.status) o.status.n++
  return `${v} ${o.ttl} ${o.start}`
}
function load(arr: [string, Entry][]) {
  const out: string[] = []
  for (const [k, entry] of arr) {
    const options = { ...entry }
    if (options.start) options.start = options.start + 100
    out.push(k + ':' + set(entry.value, options))
  }
  return out.join(' ')
}
console.log(load([['a', { value: 1, ttl: 5, start: 1 }], ['b', { value: 2 }]]))
const st = { n: 0 }
const o2 = { ttl: 3, status: st, extra: true }
set(1, o2)
console.log(st.n, seen.length, seen[0].start)

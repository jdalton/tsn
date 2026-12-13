function getIn(path: Iterable<unknown> | null): string {
  if (!path) return '-'
  const out: string[] = []
  for (const p of path) out.push(typeof p + ':' + String(p))
  return out.join(',')
}
console.log(getIn(['k0', 'k1', 3]), getIn(null), getIn(['nested', 'ok']))
const s = new Set<string>(['a', 'b', 'a'])
console.log(s.size)

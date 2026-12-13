type Result = [[string, Record<string, number>][], string[]] | [[string, Record<string, string>][]]
function route(path: string): Result {
  const m = path.match(/^\/(?:user\/([^/]+)()|post\/([^/]+)())$/)
  if (!m) return [[['static', { a: 'b' }]]]
  const idx = m.indexOf('', 1)
  return [[[idx === 2 ? 'user' : 'post', { id: idx === 2 ? 1 : 3 }]], m]
}
class Req {
  r: Result
  constructor(r: Result) { this.r = r }
  value(key: any): string | undefined {
    return this.r[1] ? this.r[1][key as any] : key
  }
  param(): string | undefined {
    const [name, map] = this.r[0][0]
    return this.value((map as any).id ?? (map as any).a)
  }
}
for (const p of ['/user/7', '/post/9', '/x']) {
  const q = new Req(route(p))
  console.log(p, q.param(), p === '/x' ? q.value('s') : q.value(2), p === '/x' ? '-' : q.value(4))
}

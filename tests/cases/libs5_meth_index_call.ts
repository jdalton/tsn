// obj[k](): k is a union of several method names (hono's request.ts: new Response(body)[key]()).
class R {
  v = 'body'
  text(): Promise<string> { return Promise.resolve(this.v) }
  json(): Promise<any> { return Promise.resolve(JSON.parse('{"a":1}')) }
  len(): Promise<number> { return Promise.resolve(this.v.length) }
}
type K = 'text' | 'json' | 'len'
async function get(key: K): Promise<unknown> {
  return new R()[key]()
}
async function main() {
  console.log(await get('text'), JSON.stringify(await get('json')), await get('len'))
  const r = new R()
  for (const k of ['len', 'text'] as K[]) console.log(await r[k]())
}
main()

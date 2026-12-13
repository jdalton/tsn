// An object whose optional fields are added later and then enumerated by Object.keys / for-in (hono's bodyCache: built as `{}`, then filled in by key):
// Node enumerates in the order they were added; the next pass stores by dictionary instead.
export {}
type BodyX = { json: any; text: string; num: number }
class Req {
  bodyCache: Partial<BodyX> = {}
  get(key: keyof BodyX): string {
    const c = this.bodyCache[key]
    if (c) return 'cached ' + key
    for (const k in this.bodyCache) {
      return 'other ' + k
    }
    this.bodyCache.text = 'x'
    return 'fresh'
  }
}
const r = new Req()
console.log(Object.keys(r.bodyCache).length)
r.bodyCache.num = 3
r.bodyCache.json = { a: 1 }
console.log(Object.keys(r.bodyCache).join(','), r.get('text'))
const r2 = new Req()
console.log(r2.get('text'), r2.get('text'), Object.keys(r2.bodyCache)[0], r2.bodyCache.text)
const cacheKey = (Object.keys(r2.bodyCache) as Array<keyof BodyX>)[0]
console.log(cacheKey)

// delete o.f: an optional field (on a fixed-size object or class instance) is written as undefined; a key is deleted from a dictionary in a dynamic value
interface Ctx { anchors: number; onCreate?: (r: number) => void }
const ctx: Ctx = { anchors: 1, onCreate: r => console.log('created', r) }
if (ctx.onCreate) ctx.onCreate(1)
delete ctx.onCreate
console.log(ctx.onCreate === undefined, 'onCreate' in ctx, JSON.stringify(ctx))
class Item { key?: string; value?: string; sep: string[] = [] }
const it = new Item()
it.key = 'k'
if (it.key) it.value = it.key
delete it.key
console.log(it.key, it.value, JSON.stringify(it))
const d: any = JSON.parse('{"a":1,"b":2}')
delete d.a
console.log(JSON.stringify(d))

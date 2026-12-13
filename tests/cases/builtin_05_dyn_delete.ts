const sub: any = { a: 1, b: 2, c: 3 }
const keys: ('a' | 'c')[] = ['a', 'c']
for (const k of keys) delete sub[k]
console.log(JSON.stringify(sub))
const d: any = JSON.parse('{"x":1,"y":2}')
delete d.x
console.log(JSON.stringify(d), delete d['nope'])

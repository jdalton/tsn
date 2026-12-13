// new Set(string): a set of characters split by code point
const s = new Set('abcabc')
console.log(s.size, [...s].join(','))
const ch = new Set('().*{}+?[]^$\\!')
console.log(ch.size, ch.has('('), ch.has('a'), [...ch].join(''))
console.log(new Set('').size)
// A surrogate pair (emoji) counts as one character by code point
const u = new Set('a\u{1F600}b')
console.log(u.size, [...u].map(c => c.length).join(','))
const t = new Set<string>('xy')
console.log(t.size, t.has('x'))

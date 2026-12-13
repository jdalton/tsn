// A RegExp match spread into a rest parameter (mdast-util-find-and-replace's `replace(...match, matchObject)`): every element of the
// match is passed, a group that did not participate as undefined.
type ReplaceFunction = (...parameters: Array<any>) => string
const replace: ReplaceFunction = (...args) => args.map((a) => (a === undefined ? 'U' : typeof a === 'object' ? 'obj' : String(a))).join('|') + ' #' + args.length
const re = /(a)(x)?(b)/g
let m = re.exec('zab ab')
const out: string[] = []
while (m) {
  out.push(replace(...m, { index: m.index }))
  m = re.exec('zab ab')
}
console.log(out.join(' ; '))

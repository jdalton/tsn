// Using an ordinary string array as a match result (RegExpMatchArray): the qmarksTestNoExt([$0]) style.
// An array literal produces an ordinary array with no index / input: reading them is undefined.
const pair = ([$0, ext = '']: RegExpMatchArray) => `[${$0}][${ext}]`
console.log(pair(['?ab', 'cd']))
console.log(pair(['?ab']))
const len = ([$0]: RegExpMatchArray) => $0.length
console.log(len(['abc']))
// After wrapping as a match result, index / input are still undefined (same as Node)
const where = (m: RegExpMatchArray) => {
  const i: number | undefined = m.index
  const s: string | undefined = m.input
  const g: { [k: string]: string } | undefined = m.groups
  return (i === undefined ? 'no-index' : String(i)) + '/' + (s === undefined ? 'no-input' : s) + '/' + (g === undefined ? 'no-groups' : 'groups')
}
console.log(where(['x']))
// A real match result still works (has index / input)
const m = 'xx12-34yy'.match(/(\d+)-(\d+)/)
if (m) console.log(m[0], m[1], m[2], m.index, m.input?.length)
// Using a match result as a string array, and a string array as a match result, converting back and forth
const strs = (m: RegExpMatchArray): string[] => m.map(x => x.toUpperCase())
console.log(strs(['a', 'b']).join(','))

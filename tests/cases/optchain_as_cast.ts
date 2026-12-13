// (prev?.value as { end: Tok[] })?.end: as asserts the possibly-absent prev?.value into an object, but ?. must still handle the case where it has no value (yaml's parser line 518)
type Tok = { source: string }
type Item = { start: Tok[]; value?: { type: string; end?: Tok[] } }
function lastEnd(items: Item[]): string {
  const prev = items[items.length - 2]
  const end = (prev?.value as { end: Tok[] })?.end
  if (Array.isArray(end)) {
    end.push({ source: '#' })
    return end.map(t => t.source).join('')
  }
  return 'none'
}
console.log(lastEnd([{ start: [] }, { start: [] }, { start: [] }]))
console.log(lastEnd([{ start: [] }, { start: [] }]))
console.log(lastEnd([{ start: [], value: { type: 'x' } }, { start: [] }]))
console.log(lastEnd([{ start: [], value: { type: 'x', end: [{ source: 'a' }] } }, { start: [] }]))

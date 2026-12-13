// A destructured parameter with a default (minimatch's unescape(s, { windowsPathsNoEscape = false } = {})):
// When the call site omits it or passes undefined, destructure using the default; it must not pass a pointer as a struct
type Pick2 = { windowsPathsNoEscape?: boolean; magicalBraces?: boolean }
const unescape = (s: string, { windowsPathsNoEscape = false, magicalBraces = false }: Pick2 = {}): string =>
  s + '|' + String(windowsPathsNoEscape) + '|' + String(magicalBraces)
console.log(unescape('a'))
console.log(unescape('b', { windowsPathsNoEscape: true }))
console.log(unescape('c', undefined))
console.log(unescape('d', {}))

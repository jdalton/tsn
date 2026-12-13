const take = (s: string): string => '<' + s + '>'
function f(token: string) {
  const pattern =
    token.length === 1 ? ['', '', 'ONE'] : token.length === 2 ? null : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/)
  if (pattern) {
    const name = pattern[1]
    let regexpStr = pattern[2] || 'LABEL'
    if (name && pattern[2]) {
      regexpStr += '!'
    }
    console.log(take(name), regexpStr, name !== '')
  } else {
    console.log('none')
  }
}
f('a')
f('ab')
f(':id')
f(':id{[0-9]+}')
f('plain')

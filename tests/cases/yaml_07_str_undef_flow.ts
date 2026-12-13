// yaml's lexer: an out-of-range index read (undefined) is passed down as string: the return value of the private method charAt, parameters only used for comparison,
// function-typed parameters that receive arrow functions (pushUntil(test)), switch (...) { case undefined: ... }
function isEmpty(ch: string) {
  switch (ch) {
    case undefined:
    case ' ':
    case '\n':
      return true
    default:
      return false
  }
}
const invalid = new Set('[]{},')
const isNotAnchorChar = (ch: string) => !ch || invalid.has(ch)
class Lexer {
  buffer = ''
  pos = 0
  private charAt(n: number) {
    return this.buffer[this.pos + n]
  }
  private pushUntil(test: (ch: string) => boolean) {
    let i = this.pos
    let ch = this.buffer[i]
    while (!test(ch)) ch = this.buffer[++i]
    const s = this.buffer.slice(this.pos, i)
    this.pos = i
    return s
  }
  scan(src: string) {
    this.buffer = src
    const out: string[] = []
    while (this.pos < src.length) {
      const ch = this.charAt(0)
      const next = this.charAt(1)
      switch (this.charAt(0)) {
        case '&':
          this.pos++
          out.push('anchor:' + this.pushUntil(isNotAnchorChar))
          break
        case ' ':
          this.pos++
          break
        default:
          out.push('plain:' + this.pushUntil(c => isEmpty(c) || c === '#') + (isEmpty(next) ? '.' : '') + (ch === '-' ? 'D' : ''))
      }
    }
    out.push(String(this.charAt(0) === undefined) + String(isEmpty(this.charAt(5))))
    return out.join(' ')
  }
}
console.log(typeof BigInt !== 'undefined', typeof BigInt, typeof Map, typeof parseInt)
const src = 'a -b'
for (let i = 0; i <= src.length; i++) console.log(i, isEmpty(src[i]))
console.log(new Lexer().scan('- x &an y'))
console.log(new Lexer().scan('&a'))

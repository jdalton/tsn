// Array-destructuring a string (by code point): positions that are too short are undefined, passed to the string parameter of a const arrow function (yaml lexer's const [ch0, ch1] = this.peek(2), isEmpty(ch1)).
const isEmpty = (ch: string) => !ch || ch === ' ' || ch === '\n'
class Lx {
  buffer = ''; pos = 0; atEnd = false
  peek(n: number) { return this.buffer.substr(this.pos, n) }
  start(): string {
    const [ch0, ch1] = this.peek(2)
    if (!ch1 && !this.atEnd) return 'more'
    if ((ch0 === '-' || ch0 === '?') && isEmpty(ch1)) return 'seq'
    return 'doc:' + ch0
  }
}
const l = new Lx()
for (const [b, end] of [['- a', true], ['-', false], ['-', true], ['ab', true], ['é€x', true], ['', true]] as [string, boolean][]) {
  l.buffer = b; l.atEnd = end
  console.log(JSON.stringify(b), l.start())
}
const [x, y, z] = 'h😀'
console.log(x, y, z === undefined)

const buffer = 'ab  \t'
function skip(i: number) {
  let ch = buffer[i]
  while (ch === ' ' || ch === '\t') ch = buffer[++i]
  return [i, ch === undefined, ch ?? 'U'] as const
}
for (let i = 0; i <= buffer.length; i++) console.log(skip(i).join(' '))
let ch: string
let n = 0
for (let i = 0; (ch = buffer[i]); ++i) n += ch.length
console.log(n)

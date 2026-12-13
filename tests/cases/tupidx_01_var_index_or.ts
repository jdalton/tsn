class S { n: string; constructor(n: string) { this.n = n } }
const never = new S('never')
function pick<A extends S, B extends S[]>(xs: [A, ...B], len: number): string[] {
  const out: string[] = []
  for (let i = 0; i < len; i++) out.push((xs[i] || never).n)
  return out
}
console.log(pick([new S('a'), new S('b')], 4).join(','))
const words: string[] = ['x']
console.log(words[2] || 'dflt', words[0] || 'no')
const nums = [1, 2]
console.log(nums[5] || 7)

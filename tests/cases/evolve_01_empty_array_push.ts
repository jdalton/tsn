type F = { msg: string; code: number }
function* run(n: number): Generator<[F | undefined, unknown]> { for (let i = 0; i < n; i++) yield [i % 2 ? { msg: 'm' + i, code: i } : undefined, i] }
function v(n: number): (string | F)[] {
  const failures = []
  for (const [failure] of run(n)) {
    if (failure) {
      failures.push(failure)
    }
  }
  return ['head', ...failures]
}
console.log(JSON.stringify(v(4)))
const names = []
names.push('a')
names.push('b')
console.log(names.join('+'), names.length)

// Sync generators: for…of iteration, local variables across yield, parameters, early termination
function* count(from: number, to: number) {
  let total = 0
  for (let i = from; i <= to; i++) {
    total += i
    yield i
  }
  console.log('count done, total', total)
}

for (const n of count(1, 4)) {
  console.log('got', n)
}

function* words(s: string): Generator<string> {
  let cur = ''
  for (const ch of s) {
    if (ch === ' ') {
      if (cur) yield cur
      cur = ''
    } else {
      cur += ch
    }
  }
  if (cur) yield cur
}

const ws: string[] = []
for (const w of words('the quick  brown fox')) ws.push(w.toUpperCase())
console.log(ws.join('|'))

// Early break: no longer continue
let seen = 0
for (const n of count(10, 100)) {
  seen++
  if (n >= 12) break
}
console.log('seen', seen)

// Conditionals and while inside a generator
function* collatz(n: number) {
  while (n !== 1) {
    yield n
    n = n % 2 === 0 ? n / 2 : 3 * n + 1
  }
  yield 1
}
const steps: number[] = []
for (const x of collatz(6)) steps.push(x)
console.log(steps.join(','))

function* gen(n: number): Generator<[string, number]> { for (let i = 0; i < n; i++) yield ['k' + i, i] }
const [...all] = gen(3)
console.log(all.length, all.map((t) => t[0]).join(','))
const [first, ...others] = gen(4)
console.log(first[0], others.length, others[2][1])
const arr = [1, 2, 3, 4]
const [a, b, ...rest] = arr
rest.push(9)
console.log(a, b, rest.join(','), arr.join(','))
const [x, ...[y, z]] = ['p', 'q', 'r']
console.log(x, y, z)
function f(...xs: number[]) { const [h, ...t] = xs; return h + ':' + t.length }
console.log(f(1, 2, 3), f())

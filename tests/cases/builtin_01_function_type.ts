function isFn(v: unknown): v is Function { return typeof v === 'function' }
const vals: unknown[] = [() => 1, 'x', function named() {}, 3]
console.log(vals.map(isFn).join(','))
const fs: Function[] = [() => 2, (a: number) => a]
console.log(fs.length, typeof fs[0], typeof fs[1])
function keep<T>(x: T): T[] { return [x] }
const k = keep<Function>(() => 3)
console.log(k.length, typeof k[0])

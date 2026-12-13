// A value cast via as to a function type but not actually a function: typeof answers with the original value, and it does not stop on the spot
interface O { f?: () => number; g?: (x: string) => string }
function check(o: O) {
  if (o.f !== undefined && typeof o.f !== 'function') return 'f not fn: ' + typeof o.f
  return 'ok ' + (o.f ? o.f() : -1)
}
console.log(check({ f: 1 as unknown as () => number }))
console.log(check({ f: () => 7 }), check({}))
const g = 'str' as unknown as (x: string) => string
console.log(typeof g, typeof ({ g } as O).g)

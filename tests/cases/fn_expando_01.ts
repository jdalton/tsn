// Properties attached to a function declaration (yaml's `visit.BREAK = BREAK as symbol`): TS treats them as the function's namespace members, and at runtime they are properties on the function object
const BREAK = Symbol('break visit')
export function visit(n: number): number | symbol {
  return n > 2 ? visit.BREAK : n * 2
}
visit.BREAK = BREAK as symbol
visit.count = 0
function bump() { visit.count++ ; visit.count += 2 }
bump()
console.log(String(visit(1)), visit(3) === BREAK, visit.count, typeof visit.BREAK)

// When the type is typeof f (with default parameters), a call may omit arguments; attaching properties to the function returns typeof f
type Opts = { x?: number; static?: boolean }
const f = (a: string, b: string, c: Opts = {}) => a + b + (c.x ?? 0)
f.sep = '/'
console.log(f('a', 'b'), f.sep)
const g: typeof f = f
console.log(g('a', 'b'), g.sep)
const mk = (def: Opts): typeof f => {
  const m = (a: string, b: string, c: Opts = def) => a + b + (c.x ?? 0)
  m.sep = '/'
  return m
}
const d = mk({ x: 7 })
console.log(d('p', 'q'), d('p', 'q', { x: 1 }), d.sep)

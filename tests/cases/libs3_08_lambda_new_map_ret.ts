type F = (a: number) => Map<number, string>
const f: F = (a) => { const m = new Map(); m.set(a, 'x'); return m }
console.log(f(3).get(3))
const g: Record<string, F> = { k: (a) => { const m = new Map(); m.set(a, 'y'); return m } }
console.log(g.k(1).get(1))

// === between two dynamic values (the reviver's v1 !== v0) does not prevent copying one kind of object into another elsewhere
type Opts = { a: number; b?: string; c: boolean }
type Ctx = { a: number; b?: string }
function use(c: Ctx) { return c.a + (c.b ?? '-') }
function revive(f: (k: unknown, v: unknown) => unknown, vals: unknown[]) {
  let changed = 0
  for (let i = 0; i < vals.length; i++) {
    const v0 = vals[i]
    const v1 = f(String(i), v0)
    if (v1 !== v0) { vals[i] = v1; changed++ }
  }
  return changed
}
const o: Opts = { a: 1, b: 'x', c: true }
const o2 = { a: 2, c: false }
console.log(use(o), use(o2))
const arr: unknown[] = [1, 'a', { k: 1 }, [2]]
console.log(revive((k, v) => (k === '1' ? 'b' : v), arr), JSON.stringify(arr))

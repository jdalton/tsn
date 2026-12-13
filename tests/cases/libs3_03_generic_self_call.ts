// A generic function recursively calling itself in its body, with <T> written explicitly
interface Tree<T> { v: T; kids: Tree<T>[] }
function sum<T>(t: Tree<T>, f: (x: T) => number): number {
  let s = f(t.v)
  for (const k of t.kids) s += sum<T>(k, f)
  return s
}
const t: Tree<string> = { v: "ab", kids: [{ v: "c", kids: [] }, { v: "def", kids: [] }] }
console.log(sum(t, (x) => x.length))
function count<T>(n: number, v: T): T[] {
  if (n === 0) return []
  const rest = count<T>(n - 1, v)
  rest.push(v)
  return rest
}
console.log(count(3, "z").join(","))

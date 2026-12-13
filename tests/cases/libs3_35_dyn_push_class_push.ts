// .push() on a dynamic value, where the program also has a class with a push method (minisearch's bench uses Date.now, bringing in a lib with a class that has push):
// if at runtime it is an array, put it into the array; only if it is an object of that class is it dispatched by class
type MatchInfo = { [term: string]: string[] }
class Stack { items: number[] = []; push(n: number) { this.items.push(n); return this.items.length } }
const getOwnProperty = (object: any, property: string) =>
  Object.prototype.hasOwnProperty.call(object, property) ? object[property] : undefined
const m: MatchInfo = { a: ["x"] }
for (const [t, f] of [["a", "y"], ["b", "z"], ["a", "w"]]) {
  const match = getOwnProperty(m, t)
  if (match) {
    console.log(match.push(f))
  } else {
    m[t] = [f]
  }
}
const st = new Stack()
const anyS: any = st
anyS.push(5)
console.log(JSON.stringify(m), st.items.join(","), st.push(6))

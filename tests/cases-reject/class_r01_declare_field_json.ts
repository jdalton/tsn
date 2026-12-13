// expect-error: error[TSN2013]: class Base has fields declared with declare and assigned later: property order is determined by assignment order, so the JSON output order cannot be determined, not supported yet
// Fields declared with declare become own properties only when assigned: the order in JSON is the assignment order, which can't be determined at compile time
class Base {
  declare tag?: string
  value: unknown = 1
}
class Num extends Base {
  declare format?: string
}
const a = new Num()
a.format = "HEX"
a.tag = "!int"
console.log(JSON.stringify(a))

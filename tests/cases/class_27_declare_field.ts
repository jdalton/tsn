// A declared optional field absent from the ancestor (yaml's Scalar: `declare format?: string`, assigned only during parsing): it is a real property.
// A subclass redeclaring a parent's field with declare (narrowing the type) still takes no space.
class Base {
  declare tag?: string
  value: unknown = 1
}
class Num extends Base {
  declare value: number
  declare format?: string
  declare minFractionDigits?: number
  constructor(v: number) {
    super()
    this.value = v
  }
}
const a = new Num(3)
console.log(a.format, a.tag, a.minFractionDigits === undefined)
a.format = "HEX"
a.tag = "!int"
a.minFractionDigits = 2
console.log(a.format, a.tag, a.minFractionDigits, a.value)

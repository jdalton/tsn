type Env = { Bindings?: object; Variables?: object }
type BlankEnv = {}
class Ctx<E extends Env = any> {
  env: E["Bindings"] = undefined
  n = 1
}
class App<E extends Env = BlankEnv, P extends string = "/"> {
  base: P
  constructor(p: P) { this.base = p }
  make(): Ctx<E> { return new Ctx() }
}
const a = new App("/x")
console.log(a.base, a.make().n)
let x: {} = 5
console.log(x)
x = "s"
console.log(x)

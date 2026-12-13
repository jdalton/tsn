// expect-error: error[TSN2017]: a ...rest parameter whose type is a tuple with optional elements, while the function uses the length of args (or passes args on whole): not supported yet
class A {
  f: (a: string, b?: number, c?: string) => string = (a, ...rest) => a + '|' + rest.length + '|' + rest[0] + '|' + rest[1]
}
const x = new A()
console.log(x.f('x', 1, 'y'))
console.log(x.f('x', 2))
console.log(x.f('x'))
const g: (a: string, b?: number) => string = (a, ...rest) => a + rest.length
console.log(g('q'), g('q', 3))

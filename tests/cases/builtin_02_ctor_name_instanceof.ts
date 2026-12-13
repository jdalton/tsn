class Foo {}
class Bar extends Foo {}
function inst<T extends { new (...args: any): any }>(C: T) {
  return (v: unknown) => (v instanceof C ? 'yes ' + C.name : 'no ' + C.name)
}
console.log(inst(Foo)(new Bar()), inst(Bar)(new Foo()), inst(Date)(new Date(0)), inst(Date)('x'))

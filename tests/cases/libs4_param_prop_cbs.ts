// tsn-node-flags: --experimental-transform-types
interface Cbs { ontext(s: string): void }
class P {
  constructor(private readonly cbs: Cbs) {}
  run() { this.cbs.ontext("x") }
}
new P({ ontext: (s: string) => console.log(s) }).run()
// node: x
// tsn: reading .cbs on class P is not supported yet (using a method as a value is not supported yet)
class Base2 {
  constructor(protected readonly emit: (x: number) => void) {}
}
class Sub2 extends Base2 {
  go() { this.emit(1) }
}
new Sub2((x: number) => console.log(x)).go()
// node: 1
// tsn: method emit was not found on class Sub

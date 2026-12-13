// tsn-node-flags: --experimental-transform-types
// An interface's optional method has no class implementation, so its value is always undefined: the ?. call is never reached (htmlparser2's EntityErrorProducer)
interface Errs { missing(): void; bad(code: number): number }
class Dec {
  constructor(private readonly errors?: Errs) {}
  run(n: number): number {
    this.errors?.missing();
    return (this.errors?.bad(n) ?? 0) + n;
  }
}
const d = new Dec();
console.log(d.run(3), new Dec(undefined).run(4));

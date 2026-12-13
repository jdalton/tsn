// Calling a class's optional function field directly (@noble/curves's ScalarMultiplier: this.randomBytes(…)); when there is no value it is a TypeError
type RandomBytes = (n?: number) => Uint8Array;
interface P {
  n: number;
}
class SM<PC extends P = P> {
  private readonly randomBytes?: RandomBytes;
  readonly p: PC;
  constructor(p: PC, randomBytes?: RandomBytes) {
    this.p = p;
    this.randomBytes = randomBytes;
  }
  raw(): number {
    return this.randomBytes!(2).length;
  }
  blind(): number {
    if (this.randomBytes === undefined) throw new Error('randomBytes is required');
    const b = this.randomBytes(4);
    return b.length + this.p.n;
  }
}
const sm = new SM({ n: 5 }, (n) => new Uint8Array(n ?? 1));
console.log(sm.blind());
const sm2 = new SM({ n: 1 });
try {
  sm2.blind();
} catch (e) {
  console.log((e as Error).message);
}
try {
  sm2.raw();
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
console.log(sm.raw());

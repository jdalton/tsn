// w-v2v1 (v1's typed `this` fields, by v2's contracts): a method that destructures `this` (`const { A, B } = this`, noble-hashes'
// process) reads the fields at their contract slots and, for fields declared `number`, as numbers; a base constructor that
// reads a field it stored before (`this.view = make(this.buffer)`) and a subclass constructor with a parameter default
// (`constructor(n = 32)`) keep the layout. Subclasses that redefine the fields, an accessor in a subclass named like a key the
// base constructor reads, and a `this` that is not an instance must behave as in Node.
function make(b: number[]): { len: number } {
  return { len: b.length };
}

abstract class Base {
  readonly size: number;
  protected buffer: number[];
  protected view: { len: number };
  protected pos = 0;
  constructor(size: number) {
    this.size = size;
    this.buffer = new Array(size).fill(1);
    this.view = make(this.buffer);
  }
  protected abstract process(x: number): void;
  run(n: number): number {
    for (let i = 0; i < n; i++) this.process(i);
    return this.view.len + this.pos;
  }
}

class Sum extends Base {
  protected A: number = 1;
  protected B: number = 2;
  protected C: number = 3;
  constructor(size: number = 4) {
    super(size);
  }
  protected process(x: number): void {
    let { A, B, C } = this;
    for (let i = 0; i < 16; i++) {
      const t = (A + B + x) | 0;
      A = B;
      B = C ^ i;
      C = t;
    }
    this.A = (A + this.A) | 0;
    this.B = (B + this.B) | 0;
    this.C = (C + this.C) | 0;
  }
  digest(): number[] {
    const { A, B, C } = this;
    return [A, B, C];
  }
}

// the same fields, other initial values (SHA224 over SHA256)
class Sum2 extends Sum {
  protected A: number = 7;
  protected B: number = 8;
  protected C: number = 9;
  constructor() {
    super(3);
  }
}

// a subclass with an accessor of its own (TypeScript allows no accessor over a field Base declares)
class Odd extends Base {
  protected A: number = 5;
  log: string[] = [];
  get extra(): number {
    return this.A + this.view.len;
  }
  set extra(v: number) {
    this.A = v | 0;
  }
  protected process(x: number): void {
    const { A } = this;
    this.A = (A * 3 + x) | 0;
  }
  a(): number {
    return this.A;
  }
}

const s = new Sum();
console.log(s.run(1000), s.digest().join(","));
const s2 = new Sum2();
console.log(s2.run(1000), s2.digest().join(","));
const o = new Odd(5);
console.log(o.run(100), o.a(), o.extra);
o.extra = 12;
console.log(o.run(10), o.a());
// a method called on something else: destructuring reads what is there
const fake = { A: 4, B: 5, C: 6 };
console.log(Sum.prototype.digest.call(fake as any).join(","));
try {
  Sum.prototype.digest.call(undefined as any);
} catch (e) {
  console.log((e as Error).constructor.name);
}

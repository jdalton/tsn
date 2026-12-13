// An object whose methods are function-valued fields (a fixed-field struct) used as an interface with methods:
// calls go through the interface, a class instance can be behind the same interface, identity is kept,
// writes through the original object are seen through the interface, and a function taking the struct is
// used as one taking the interface (its argument converts back to the original object).
interface Counter {
  bump(by: number): number;
  label(): string;
  readonly name: string;
}

type CounterImpl = {
  bump: (by: number) => number;
  label: () => string;
  name: string;
  extra: number;
};

function makeCounter(name: string): CounterImpl {
  let n = 0;
  const impl: CounterImpl = {
    bump: (by) => (n += by),
    label: () => name + "=" + n,
    name,
    extra: 0,
  };
  return impl;
}

class ClassCounter implements Counter {
  n = 100;
  name: string;
  constructor(name: string) {
    this.name = name;
  }
  bump(by: number): number {
    this.n -= by;
    return this.n;
  }
  label(): string {
    return "class " + this.name + "=" + this.n;
  }
}

function useIt(c: Counter): string {
  c.bump(2);
  c.bump(3);
  return c.label() + " (" + c.name + ")";
}

const impl = makeCounter("a");
const c1: Counter = impl;
const c2: Counter = impl;
console.log(useIt(c1));
console.log(useIt(new ClassCounter("k")));
console.log(c1 === c2, c1.bump(10));
impl.name = "renamed";
console.log(c1.name, c1.label());

const all: Counter[] = [impl, new ClassCounter("m"), makeCounter("b")];
for (const c of all) console.log(c.bump(1), c.label());

// A function taking the struct used where one taking the interface is wanted
const viaStruct: (c: CounterImpl) => string = (c: Counter) => c.label();
console.log(viaStruct(impl));

// A method replaced by assignment on the instance (this.log = …): when dispatched through an interface and called as this.log(...) inside a method, the replacement must be invoked
interface L {
  log(s: string): string;
  run(): string;
}
class A implements L {
  constructor(loud: boolean) {
    if (loud) this.log = (s: string) => s.toUpperCase() + '!';
  }
  log(s: string): string {
    return s;
  }
  run(): string {
    return this.log('hi') + '/' + this.log('yo');
  }
}
class B implements L {
  log(s: string): string {
    return '[' + s + ']';
  }
  run(): string {
    return this.log('b');
  }
}
const xs: L[] = [new A(false), new A(true), new B()];
for (const x of xs) console.log(x.log('x'), x.run());

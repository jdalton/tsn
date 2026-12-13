// expect-error: error[TSN2011]: conversion between two classes with no inheritance relationship (A, B) is not supported yet: they are only shape-compatible, with separate instance layouts and methods
// The two classes are only structurally compatible (TypeScript is structural, so type checking passes), but have no inheritance relationship:
// In C they are two structs with different field layouts and two sets of methods; using an A instance's pointer as a B instance reads the wrong fields and calls the wrong methods.
class A {
  x: number = 1;
  y: string = "a";
  hello(): string {
    return "A" + this.x;
  }
}
class B {
  y: string = "b";
  x: number = 2;
  hello(): string {
    return "B" + this.x;
  }
}
function f(b: B): void {
  console.log(b.x, b.y, b.hello());
}
f(new B());
f(new A());

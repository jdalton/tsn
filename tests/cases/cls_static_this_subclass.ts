// this in a static method may be the subclass when a subclass exists (in B.make(), this is B): pass the class record on the left of the dot at the call site (see codegen/statthis.rs)
class A {
  static tag(): string { return 'A'; }
  static make(): string { return this.tag(); }
}
class B extends A {
  static tag(): string { return 'B'; }
}
console.log(B.make());

// Fuzz-fix leftover: one-sided static accessors. A class declaring only a static setter reads as undefined; a subclass overriding only
// one half gets an own accessor pair whose missing half shadows the inherited pair (sloppy CommonJS: getter-only writes are covered in the ESM case).
class A {
  static get full(): number { return 7; }
  static set full(v: number) { console.log("set A", v); }
  static get getOnly(): string { return "g"; }
  static set setOnly(v: string | undefined) { console.log("set setOnly", v); }
}
class B extends A {
  static set full(v: number) { console.log("set B", v); }
}
class W {
  static last = 0;
  static set w(v: number) { W.last = v; }
}
console.log(A.full, A.getOnly, A.setOnly);
console.log(B.full, B.getOnly, B.setOnly);
B.full = 1;
B.setOnly = "x";
A.setOnly = "y";
W.w = 5;
console.log(W.last, W.w);

// Fuzz-fix leftover, the other half: a class declaring only a static getter (or a subclass overriding only the getter) has no setter;
// in an ES module the assignment throws a TypeError.
export {};
class A {
  static get full(): number { return 7; }
  static set full(v: number) { console.log("set A", v); }
}
class C extends A {
  static get full(): number { return 99; }
}
class G {
  static get g(): string { return "gg"; }
}
try {
  // @ts-expect-error g has only a getter
  G.g = "x";
  console.log("no throw G");
} catch (e) { console.log(e instanceof TypeError); }
try {
  // @ts-expect-error full has only a getter on C
  C.full = 3;
  console.log("no throw C");
} catch (e) { console.log(e instanceof TypeError); }
console.log(C.full, G.g);

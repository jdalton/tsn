// Bug (bug1 report 2.4): re-declaring a field that already exists in the parent class in a subclass duplicates members in the generated C struct, which fails to compile.
class A {
  kind: string = "a";
  n: number = 1;
  tags: string[] = ["base"];
  opt: number | undefined = 5;
  describe(): string { return this.kind + ":" + this.n + ":" + this.tags.join("/") + ":" + String(this.opt); }
}
class B extends A {
  kind: string = "b";
  tags: string[] = ["derived", "x"];
  extra: number = 7;
}
class C extends B {
  kind: string = "c";
  n: number = 3;
  opt: number | undefined = undefined;
}
console.log(new A().describe());
console.log(new B().describe() + " " + new B().extra);
console.log(new C().describe() + " " + new C().extra);
console.log(new B().kind + new C().kind + new A().kind);

// The parent constructor sees the parent's initial value; the subclass's initial value is written only after super().
class Base {
  label: string = "base";
  seen: string;
  count: number = 0;
  constructor(suffix: string) { this.seen = this.label + suffix; this.count += 1; }
  who(): string { return this.label + "(" + this.seen + ")" + this.count; }
}
class Derived extends Base {
  label: string = "derived";
  count: number = 10;
  constructor() { super("!"); this.count += 5; }
}
class Plain extends Base {
  label: string = "plain";
  constructor(l: string) { super("?"); this.label = this.label + l; }
}
console.log(new Base("#").who());
console.log(new Derived().who());
console.log(new Plain("p").who());

// Read and write the same field through the parent type.
function rename(x: A, k: string): string { const old = x.kind; x.kind = k; return old; }
const c = new C();
const oldKind = rename(c, "zz");
console.log(oldKind + "->" + c.kind + " " + c.describe());
const list: A[] = [new A(), new B(), new C()];
console.log(list.map((x) => x.kind).join(","));

// A declare field: only changes the type, takes no space, and is not re-initialized.
class Animal { name: string = "animal"; legs: number | string = 4; }
class Dog extends Animal { declare legs: number; name: string = "dog"; }
const d = new Dog();
d.legs = 3;
console.log(d.name + " " + String(d.legs));

// Static fields with the same name: each is its own.
class S1 { static id: string = "s1"; }
class S2 extends S1 { static id: string = "s2"; }
console.log(S1.id + S2.id);

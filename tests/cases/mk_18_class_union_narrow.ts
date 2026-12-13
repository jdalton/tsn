class A { pre = "<"; strong(t: string): string { return this.pre + "b>" + t; } }
class B { n = 2; strong(t: string): string { return t.toUpperCase(); } }
const xs: (A | B)[] = [new A(), new B()];
for (const x of xs) {
  if (x instanceof A) console.log("A", x.pre);
  else console.log("B", x.n);
  console.log(x.strong("q"), x === xs[0]);
}
let u: A | B | undefined = xs.length > 5 ? new A() : undefined;
console.log(u === undefined, u?.strong("z"));
u = xs[1];
console.log(u?.strong("z"), typeof u);


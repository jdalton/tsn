// A method read through an interface's optional method member, where the class's method returns a narrower type than the
// interface's (a subclass instance, `this`, a narrower object type, a number for number | undefined); every class must still
// count in the interface's get dispatch (a refused method value there reads as undefined)
interface Res { ok?: boolean; tag?: string }
interface Node2 { name: string; step?(n: number): Res | undefined; self?(): Node2; num?(): number | undefined }
interface Wide extends Res { ok: true; tag: string; extra: number }
class A implements Node2 {
  name = "a";
  step(n: number): Wide { return { ok: true, tag: "a" + n, extra: n * 2 }; }
  self(): this { return this; }
  num(): number { return 7; }
}
class B implements Node2 {
  name = "b";
  step(n: number): Res | undefined { return n > 1 ? { tag: "b" } : undefined; }
}
const ns: Node2[] = [new A(), new B()];
for (const n of ns) {
  const s = n.step;
  const r = s ? s.call(n, 2) : undefined;
  const me = n.self;
  const nu = n.num;
  console.log(n.name, typeof s, r ? `${r.ok} ${r.tag}` : "-", me ? me.call(n).name : "-", nu ? nu.call(n) : "-");
}

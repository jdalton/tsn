export {};
// Constructors under collection: `new` creates the instance (and lazily the prototype object) while the function, new.target
// and the arguments must stay rooted; prototype objects referenced from hidden classes move like any other object.
function Node(this: any, v: number, next: any) {
  this.v = v;
  this.next = next;
  this.label = "n" + v;
}
Node.prototype.sum = function (this: any) { let s = 0; let n = this; while (n !== null) { s += n.v; n = n.next; } return s; };
let list: any = null;
for (let i = 0; i < 2000; i++) {
  list = new (Node as any)(i, i % 100 === 0 ? null : list);
  if (i % 7 === 0) { const junk = new (Node as any)(-i, { pad: "x" + i }); if (junk.v > 0) list = junk; }
}
console.log(list.sum(), list.label, list instanceof (Node as any), "sum" in list);
function Maker(this: any, tag: string) {
  const self = this;
  this.tag = tag;
  this.get = () => self.tag + "!" + tag.length;
}
const made: any[] = [];
for (let i = 0; i < 300; i++) {
  const F = function (this: any, k: number) { this.k = k + i; };   // a fresh function each time: its prototype is made on first `new`
  const o = new (F as any)(i);
  made.push(new (Maker as any)("m" + i), o);
  if (!(o instanceof (F as any))) console.log("lost prototype", i);
}
console.log(made.length, made[598].get(), made[599].k, made[1], (made[3] as any).constructor === undefined);

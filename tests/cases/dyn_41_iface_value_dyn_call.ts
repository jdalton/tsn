// Calling a method on an interface-typed value put into a dynamic value: it must be boxed as a class instance (tag 5) so dynamic dispatch can find the method
interface Hash { update(b: number): Hash; digest(): number; }
class Sum implements Hash {
  s = 0;
  update(b: number): Hash { this.s += b; return this; }
  digest(): number { return this.s; }
}
const d: any = new Sum();
console.log(d.update(3).digest());
const h: Hash = new Sum();
const e: any = h;
console.log(e.update(4).digest());

// Bug: when the parent constructor or a field initializer throws, the subclass's field initialization and the rest of the constructor still run; a throw in a field initializer is also treated as "uncaught".
let seq = 0;
function nextId(limit: number): number {
  seq += 1;
  if (seq > limit) throw new Error("id limit " + seq);
  console.log("id " + seq);
  return seq;
}
function msg2(e: unknown): string { return e instanceof Error ? e.message : "?"; }
class Parent {
  name: string;
  constructor(name: string) {
    if (name === "") throw new Error("empty name");
    this.name = name;
    console.log("parent ctor " + name);
  }
}
class Child extends Parent {
  id: number = nextId(100);
  constructor(name: string) {
    super(name);
    console.log("child ctor " + this.name + " " + this.id);
  }
}
class Implicit extends Parent {
  id: number = nextId(100);
}
class FieldThrows {
  id: number = nextId(3);
  tag: string = "t" + nextId(100);
}
try { const c = new Child("a"); console.log(c.id); new Child(""); console.log("unreachable"); } catch (e) { console.log("caught " + msg2(e)); }
try { const c = new Implicit("b"); console.log(c.id); new Implicit(""); console.log("unreachable"); } catch (e) { console.log("caught " + msg2(e)); }
console.log("seq " + seq);
try { const f = new FieldThrows(); console.log(f.id + f.tag); new FieldThrows(); console.log("unreachable"); } catch (e) { console.log("caught " + msg2(e)); }
console.log("seq " + seq);

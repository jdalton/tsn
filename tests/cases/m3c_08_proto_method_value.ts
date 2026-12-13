// `C.prototype.m` read as a function value and called with `.call(this, …)` (openai client.ts:
// `const fetchWithAuth = x509 ? OpenAI.prototype.fetchWithAuth : this.fetchWithAuth; fetchWithAuth.call(this, url)`).
// The prototype's own implementation runs, even when the receiver's class overrides it.
class Base {
  name: string;
  constructor(name: string) {
    this.name = name;
  }
  greet(x: number): string {
    return "base " + this.name + " " + x;
  }
  pick(useProto: boolean): string {
    const f = useProto ? Base.prototype.greet : this.greet;
    return f.call(this, 7);
  }
}
class Sub extends Base {
  greet(x: number): string {
    return "sub " + this.name + " " + (x * 2);
  }
}
const b = new Base("b");
const s = new Sub("s");
console.log(b.pick(true));
console.log(b.pick(false));
console.log(s.pick(true));
console.log(s.pick(false));
const g = Base.prototype.greet;
console.log(g.call(s, 1));

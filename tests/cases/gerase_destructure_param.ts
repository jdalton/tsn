// A method with a destructured parameter on an erased generic class (the class itself used as a value): the parameter's representation follows the type in the signature (yaml's Document.toJS({ json, ... }))
interface Opts { json?: boolean; name?: string; n?: number }
class Box<T> {
  v: T;
  constructor(v: T) { this.v = v; }
  show({ json, name = "box", n }: Opts = {}): string {
    return `${name}:${json ? JSON.stringify(this.v) : String(this.v)}:${n ?? -1}`;
  }
  toJSON(arg?: string): string { return this.show({ json: true, name: arg }); }
}
const k = Math.max(1, 2) > 1 ? Box : Box;
const a = new k<number>(3);
const b = new Box<string>("s");
const xs: unknown[] = [a, b];
console.log(a.show(), b.show({ json: true, n: 2 }), a.toJSON("q"), (xs[1] as Box<string>).show({}));

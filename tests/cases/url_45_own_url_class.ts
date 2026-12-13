// Tests a class of the same name defined by the program: a hand-written class URL shadows the global one; it uses this one, not the built-in.
class URL {
  raw: string;
  constructor(raw: string) {
    this.raw = raw;
  }
  get href(): string {
    return "<" + this.raw + ">";
  }
  static canParse(s: string): boolean {
    return s.length > 3;
  }
  shout(): string {
    return this.raw.toUpperCase();
  }
}

const u = new URL("not really a url");
console.log(u.href, u.shout(), URL.canParse("ab"), URL.canParse("abcd"));
console.log(u instanceof URL);
const boxed: unknown = u;
console.log(boxed instanceof URL);

// The built-in URLSearchParams is not shadowed and is used as usual.
const p = new URLSearchParams("a=1&b=2");
p.append("c", "3");
console.log(p.toString(), p instanceof URLSearchParams);

function wrap(list: string[]): URL[] {
  return list.map((s) => new URL(s));
}
console.log(wrap(["x", "y"]).map((v) => v.href).join(""));

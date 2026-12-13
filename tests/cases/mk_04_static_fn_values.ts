class Pa<O = string> {
  static parse<O = string>(xs: string[]): O { return xs.join(",") as unknown as O; }
  static parseInline<O = string>(xs: string[]): O { return xs.join(";") as unknown as O; }
}
class Lx {
  static lex(s: string): string[] { return s.split(" "); }
  static lexInline(s: string): string[] { return s.split(""); }
}
class H<O = string> {
  block?: boolean;
  provideLexer() { return this.block ? Lx.lex : Lx.lexInline; }
  provideParser() { return this.block ? Pa.parse<O> : Pa.parseInline<O>; }
}
const h = new H();
h.block = true;
console.log(h.provideParser()(h.provideLexer()("a b c")));
h.block = false;
console.log(h.provideParser()(h.provideLexer()("a b c")));

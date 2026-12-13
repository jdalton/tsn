class Hooks {
  n = 0;
  mask(src: string) { return src; }
  count(src: string) { this.n++; return src + this.n; }
}
class Lexer {
  hooks: Hooks | null;
  constructor(h: Hooks | null) { this.hooks = h; }
  run(s: string): string {
    const a = this.hooks?.mask?.call({ lexer: this }, s) ?? s + "(none)";
    const h = this.hooks;
    const b = h ? h.count.call(h, a) : "-";
    return a + " " + b;
  }
}
console.log(new Lexer(new Hooks()).run("x"), new Lexer(null).run("y"));

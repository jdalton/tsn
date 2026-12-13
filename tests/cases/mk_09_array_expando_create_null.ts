type Tok = { type: string; raw: string };
type Links = Record<string, { href: string; title?: string | null }>;
type TL = Tok[] & { links: Links };
class Lx<P = string> {
  tokens: TL;
  constructor() {
    this.tokens = [] as unknown as TL;
    this.tokens.links = Object.create(null);
  }
  static lex<P = string>(s: string) { const l = new Lx<P>(); return l.lex(s); }
  lex(s: string) {
    this.tokens.push({ type: "t", raw: s });
    this.tokens.links["a"] = { href: "/x", title: null };
    return this.tokens;
  }
}
const tl = Lx.lex("q");
console.log(tl.length, JSON.stringify(tl.links), JSON.stringify(tl));

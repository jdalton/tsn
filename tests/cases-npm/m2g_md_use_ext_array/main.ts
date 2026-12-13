// pi-tui markdown.ts:235-242 at module init: `new Marked()`, setOptions with a Tokenizer subclass, then
// `use({ tokenizer: { emStrong: markedCjkFriendly().tokenizer?.emStrong }, extensions: [...EXTS] })`. The literal's `extensions`
// (a fresh copy of a readonly TokenizerExtension[]) used to be boxed as a typed array and then refused as any[] when the
// literal was converted to MarkedExtension (TsnUnsupportedError at startup).
import { Marked, Tokenizer, type TokenizerExtension, type Tokens } from "marked";
import markedCjkFriendly from "marked-cjk-friendly";

class MyTokenizer extends Tokenizer {
  override url(src: string): Tokens.Link | undefined {
    return super.url(src);
  }
}

const EXTS: readonly TokenizerExtension[] = [
  {
    name: "dollar",
    level: "inline",
    start(source) {
      const i = source.indexOf("$");
      return i >= 0 ? i : undefined;
    },
    tokenizer(source) {
      const m = /^\$([^$\n]+)\$/.exec(source);
      return m ? { type: "dollar", raw: m[0], text: m[1] } : undefined;
    },
  },
];

const parser = new Marked();
parser.setOptions({ tokenizer: new MyTokenizer() });
parser.use({
  tokenizer: { emStrong: markedCjkFriendly().tokenizer?.emStrong },
  extensions: [...EXTS],
});
const toks = parser.lexer("a $x+1$ and **强调**。b");
const para = toks[0] as Tokens.Paragraph;
console.log(para.tokens.map((t) => t.type).join(","));

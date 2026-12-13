import { Marked, Tokenizer, type TokenizerExtension, type Token } from "marked";
class MyTokenizer extends Tokenizer {
  override del(src: string) { return undefined; }
}
const ext: TokenizerExtension = {
  name: "dollar", level: "inline",
  start(src: string) { return src.indexOf("$"); },
  tokenizer(src: string) { const m = /^\$([^$]+)\$/.exec(src); return m ? { type: "dollar", raw: m[0], text: m[1] } : undefined; },
};
const p = new Marked();
p.setOptions({ tokenizer: new MyTokenizer() });
p.use({ extensions: [ext] });
const toks: Token[] = p.lexer("a $x$ ~~b~~");
console.log(toks.length, toks[0].type);

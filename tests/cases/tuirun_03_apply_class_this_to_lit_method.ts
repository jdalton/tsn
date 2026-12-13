// An object-literal method with a declared `this` type, extracted as a value and called with fn.apply(classInstance, args)
// (marked's Instance.use() wrapping marked-cjk-friendly's tokenizer.emStrong, as pi-tui's markdown.ts sets it up)
type UnknownFunction = (...args: unknown[]) => unknown;
interface Rules { inline: { strong: RegExp } }
class Tokenizer {
  rules: Rules = { inline: { strong: /^\*\*(.+?)\*\*/ } };
  lexer = { inlineTokens: (text: string) => [text.toUpperCase()] };
  emStrong(src: string, masked: string, prev = ""): { raw: string; tokens: string[] } | undefined {
    return src.startsWith("_") ? { raw: "_", tokens: ["base" + prev] } : undefined;
  }
}
interface Ext {
  tokenizer?: {
    emStrong?: (this: { rules: Rules; lexer: { inlineTokens: (t: string) => string[] } }, src: string, masked: string, prev?: string) => { raw: string; tokens: string[] } | false | undefined;
  };
}
function cjk(): Ext {
  return {
    tokenizer: {
      emStrong(this: { rules: Rules; lexer: { inlineTokens: (t: string) => string[] } }, src: string, masked: string, prev = "") {
        const { rules } = this;
        const m = rules.inline.strong.exec(src);
        if (!m) return false;
        return { raw: m[0], tokens: this.lexer.inlineTokens(m[1] + prev) };
      },
    },
  };
}
const tokenizer = new Tokenizer();
const pack = { emStrong: cjk().tokenizer?.emStrong };
const tokenizerFunc = pack.emStrong as UnknownFunction;
const prevTokenizer = tokenizer.emStrong as UnknownFunction;
const wrapped = (...args: unknown[]) => {
  let ret = tokenizerFunc.apply(tokenizer, args);
  if (ret === false) ret = prevTokenizer.apply(tokenizer, args);
  return ret;
};
for (const s of ["**bold** x", "_under", "plain"]) console.log(JSON.stringify(wrapped(s, s, "!")));

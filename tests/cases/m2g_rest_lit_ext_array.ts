// pi-tui markdown.ts:239: `markdownParser.use({ tokenizer: { emStrong: markedCjkFriendly().tokenizer?.emStrong }, extensions: [...EXTS] })`
// on marked's `use(...args: MarkedExtension[])`: the literal's `extensions` (a fresh array of typed extension objects) must arrive
// as the array the extension type declares, and the helper is called once.
interface TokenizerExtension { name: string; level: "block" | "inline"; start?: (src: string) => number | undefined }
interface TokenizerObject { emStrong?: (src: string, mask: string) => unknown }
interface MarkedExtension { gfm?: boolean; extensions?: TokenizerExtension[] | null; tokenizer?: TokenizerObject | null }
class Marked {
  exts: TokenizerExtension[] = [];
  use(...args: MarkedExtension[]): this {
    args.forEach((pack) => {
      if (pack.extensions) for (const e of pack.extensions) this.exts.push(e);
      console.log("tokenizer", typeof pack.tokenizer?.emStrong);
    });
    return this;
  }
}
const EXTS: readonly TokenizerExtension[] = [
  { name: "math", level: "inline", start: (s) => s.indexOf("$") },
  { name: "block", level: "block" },
];
let calls = 0;
function cjk(): { tokenizer?: TokenizerObject } {
  calls++;
  return { tokenizer: { emStrong: (src, mask) => src + mask } };
}
const m = new Marked();
m.use({ tokenizer: { emStrong: cjk().tokenizer?.emStrong }, extensions: [...EXTS] });
console.log(m.exts.map((e) => `${e.name}:${e.level}:${e.start?.("a$b")}`).join(" "), calls);

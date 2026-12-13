interface Generic { [index: string]: any; type: string; raw: string; tokens?: Token[] }
interface Text { type: "text"; raw: string; text: string }
interface Code { type: "code"; raw: string; lang?: string; depth: number }
type Token = Text | Code | Generic;
const toks: Token[] = [{ type: "text", raw: "a", text: "A" }, { type: "code", raw: "b", lang: "js", depth: 2 }];
for (const t of toks) {
  const g = t as Generic;
  for (const k of ["text", "lang", "depth", "raw", "nope"]) console.log(t.type, k, g[k]);
}

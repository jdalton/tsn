// `xs[i + 1]?.type` where xs holds dynamic values and i + 1 is past the end: undefined, passed to an optional parameter
// (pi-tui's markdown.ts renderToken(quoteTokens[i], width, quoteTokens[i + 1]?.type))
function render(tok: any, next?: string): string {
  return `${tok.type}->${next ?? "END"}`;
}
const toks: any[] = JSON.parse('[{"type":"paragraph"},{"type":"space"},{"type":"code"}]');
const out: string[] = [];
for (let i = 0; i < toks.length; i++) out.push(render(toks[i], toks[i + 1]?.type));
console.log(out.join(" "));
const t: string | undefined = toks[5]?.type;
console.log(t === undefined, typeof toks[0]?.type);

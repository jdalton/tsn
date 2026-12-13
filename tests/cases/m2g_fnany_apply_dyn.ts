// marked Instance.ts use(): `const f = pack.tokenizer[prop] as UnknownFunction; f.apply(tokenizer, args)` where the tokenizer's
// methods have different signatures (a value of several function representations) called as `(...args: unknown[]) => unknown`.
type UnknownFunction = (...args: unknown[]) => unknown;
type Space = (src: string) => number | false;
type Code = (src: string, lang: string, info?: string) => string | false;
type Em = (src: string, ctx: { mask: string }) => boolean;
const space: Space = (src) => (src.startsWith(" ") ? src.length : false);
const code: Code = (src, lang, info) => (src.startsWith("`") ? `${lang}:${src}:${info ?? "-"}` : false);
const em: Em = (src, ctx) => src.includes(ctx.mask);
const fns: (Space | Code | Em)[] = [space, code, em];
const calls: unknown[][] = [["  "], ["`x", "ts"], ["a**b", { mask: "**" }]];
for (let i = 0; i < fns.length; i++) {
  const f = fns[i] as UnknownFunction;
  const wrapped = (...args: unknown[]) => {
    const ret = f.apply(null, args);
    return ret === false ? "fallback" : ret;
  };
  console.log(i, wrapped(...calls[i]), f(...calls[i]));
}
console.log((fns[1] as UnknownFunction)("`y", "js", "i"), (fns[0] as UnknownFunction)("x"));

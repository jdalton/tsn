// marked Instance.ts:209 in pi: `const f = pack.tokenizer[prop] as UnknownFunction` where the tokenizer extension object is stored as a
// dictionary (its keys are enumerated and filled in later) and its value came in through a dynamic value (markedCjkFriendly()'s
// emStrong): the value is a plain dynamic function, not one of the union's member signatures.
type UnknownFunction = (...args: unknown[]) => unknown;
type Space = (src: string) => number | false;
type Code = (src: string, lang: string) => string | false;
type TokObj = { space?: Space; code?: Code };
const plugin: any = { code: (src: string, lang: string) => (src.startsWith("`") ? `${lang}:${src}` : false) };
const tok: TokObj = {};
tok.space = (src) => (src.startsWith(" ") ? src.length : false);
if (plugin.code) tok.code = plugin.code;
const args: Record<string, unknown[]> = { space: ["  x"], code: ["`y", "ts"] };
for (const prop in tok) {
  const f = tok[prop as keyof TokObj] as UnknownFunction;
  const wrapped = (...a: unknown[]) => {
    const ret = f.apply(null, a);
    return ret === false ? "fallback" : ret;
  };
  console.log(prop, wrapped(...args[prop]), f(...args[prop]));
}

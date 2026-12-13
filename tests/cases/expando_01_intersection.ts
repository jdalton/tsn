// Built-in objects with extra fields (intersection type)
type MMRegExp = RegExp & { _src?: string; _glob?: string };
function mk(glob: string): MMRegExp {
  return Object.assign(new RegExp("^" + glob.replace("*", ".*") + "$"), { _src: glob.replace("*", ".*"), _glob: glob });
}
const re = mk("a*b");
console.log(re.test("axxb"), re._glob, re._src, re.source);
const plain: MMRegExp = /x/;
console.log(plain._glob === undefined, plain.test("x"));
type Token = { type: string; text: string };
type TokensList = Token[] & { links: Record<string, string> };
const toks = [] as unknown as TokensList;
toks.links = {};
toks.push({ type: "a", text: "1" });
toks.links["k"] = "v";
console.log(toks.length, toks[0].text, JSON.stringify(toks.links), Object.keys(toks.links).length);

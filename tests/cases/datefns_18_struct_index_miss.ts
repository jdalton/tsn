// date-fns lightFormat: lightFormatters[firstCharacter as Token], where the key is not actually in the object ("-"): reads undefined, not some arbitrary field
const fmts = {
  y(n: number, t: string): string { return "Y" + n + t; },
  M(n: number, t: string): string { return "M" + n + t; },
  d(n: number, t: string): string { return "D" + n + t; },
};
type Tok = keyof typeof fmts;
function run(s: string): string {
  let out = "";
  for (const ch of s.split("")) {
    const f = fmts[ch as Tok];
    if (f) {
      out += f(1, ch);
    } else {
      out += "[" + ch + "]";
    }
  }
  return out;
}
console.log(run("y-M-d x"));
const nums = { a: 1, b: 2 };
function pick(k: string) {
  const v = nums[k as keyof typeof nums];
  return v === undefined ? "none" : String(v);
}
console.log(pick("a"), pick("b"), pick("zz"));

// The last operand of an || chain of regex groups, stored where undefined is allowed (marked-cjk-friendly's
// `rDelim = rMatch[1] || rMatch[2] || … || rMatch[6]` with `let rDelim: string | undefined`): all groups absent gives undefined
const re = /(a)|(b)|(c)?d/g;
let r: RegExpExecArray | null;
let d: string | undefined;
while ((r = re.exec("xa b d c")) != null) {
  d = r[1] || r[2] || r[3];
  if (!d) {
    console.log("none at", r.index, d === undefined, typeof d, String(d));
    continue;
  }
  console.log("got", d, r.index);
}
const m = /(x)?(y)?z/.exec("z")!;
function pick(mm: RegExpExecArray): string | undefined {
  return mm[1] || mm[2];
}
console.log(pick(m));
const r2 = /(a)?(b)?(c)?/.exec("c")!;
console.log(Boolean(r2[1] || r2[2]), Boolean(r2[2] || r2[3]), !!(r2[1] || r2[2]));

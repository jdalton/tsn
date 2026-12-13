// tsn-rxp-pct: 400
// two-byte subjects (any unit above 255 makes the whole string two-byte) on patterns that have compiled matchers for them:
// the literals of functions a loop calls, the module variables such functions match with, and patterns the module init
// builds (src/regex_c.rs Wide). Under TSN2_VERIFY every match of a matcher is compared with the engine's.
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
const WORD = /\b(\w+)\b/, SP = /\s+/g, CJK = /[一-鿿]+/g, NOTA = /[^a-z\s]+/gi, DOT = /a.c/, DOTS = /a.c/s;
const KEL = /k+/i, SS = /[ß-ÿ]+x?/i, BACK = /(.)\1/, BACKI = /([a-zé])\1/i, BEH = /(?<=日)本+/, NBEH = /(?<![a-z])\d+/;
const HEAD = /^(#{1,6})[ \t]+(.*?)[ \t]*$/m, EMO = /[\ud83c-\ud83e][\udc00-\udfff]/g, LONE = /\ud83c(?![\udc00-\udfff])/;
const built = new RegExp("^(?:" + ["日本", "中文", "abc"].join("|") + ")+(?=[\\s。]|$)");
const cls = new RegExp("[" + "α-ω" + "А-я" + "]{2,}", "g");
function one(s: string, n: number): void {
  const w = WORD.exec(s);
  out.push(n + " word " + (w ? w[1] + "@" + w.index : "null") + " " + /^\s*$/.test(s) + " " + /[^\x00-\xff]/.test(s));
  out.push(j(s.split(SP)), j(s.match(CJK)), s.replace(NOTA, "<$&>"), s.replace(/(\S)(\S)/, "$2$1"));
  out.push(j(DOT.exec(s)), j(DOTS.exec(s)), j(KEL.exec(s)), j(SS.exec(s)), j(BACK.exec(s)), j(BACKI.exec(s)), j(BEH.exec(s)), j(NBEH.exec(s)));
  const h = HEAD.exec(s);
  out.push(h ? h[1].length + ":" + h[2] + "@" + h.index : "no head", j(s.match(EMO)), String(LONE.test(s)), String(s.search(/[。！？]/)));
  out.push(j(built.exec(s)), j(s.match(cls)), s.replace(cls, x => x.toUpperCase()), j(/(?<y>\d{4})年(?<m>\d+)月/.exec(s)?.groups ?? null));
  let m: RegExpExecArray | null; const re = /([a-zα-ω]?)([^\s\w])/g; let k = 0;
  while ((m = re.exec(s)) && k++ < 4) out.push(m.index + ":" + m[2].length + ":" + re.lastIndex);
}
const subjects = ["", "plain ascii a\nc kk", "日本語のテキスト 🎉 emoji CJK 中文 한국어", "# 見出し  \nbody a c ß", "日本本本 22 a\nc K ſ ééÉ aA", "αβγ δ Привет мир! abc日本 中文。", "\ud83c x 🎉😀 tail　wide nbsp", "2024年12月10日 x9 中文abc 中文", "ÿßx Ÿ Ÿ straße  tab\tend", "ác a\ud83dc a🎉c  aa"];
for (let r = 0; r < 2; r++) for (let i = 0; i < subjects.length; i++) one(r ? subjects[i] + " " + subjects[(i + 3) % subjects.length] : subjects[i], i);
// substrings and ropes of two-byte strings; the same sites on one-byte strings again
const doc = subjects.join("\n");
for (let i = 0; i < doc.length; i += 17) one(doc.slice(i, i + 23), 100 + i);
for (let i = 0; i < 6; i++) one("x" + subjects[i] + "y" + String(i), 200 + i);
let h = 0; for (const s of out) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
console.log(out.length, h);
console.log(out.join("\n"));

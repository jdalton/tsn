// small patterns get their matcher for two-byte subjects whether or not a hot function uses them (src/regex_c.rs
// small16): module literals handed to a function as arguments (entities' escapeWithRegex shape), literals of functions no
// loop calls, every flag but u. Under TSN2_VERIFY every match of a matcher is compared with the engine's.
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
const XML = /["&'<>]/g, NBSP = /[&<> ]/g, WS = /\s+/y, WORDI = /straße|k/gi, EMPTY = /x*/g, DOTALL = /a.b/s;
const LINE = /^\w+$/gm, NAMED = /(?<k>[a-z]+)=(?<v>[^;]*)/g, SURR = /[\ud800-\udbff][\udc00-\udfff]/g, LONE = /[\ud800-\udfff]/;
const HIGH = /[Ā-￿]+/g, BACK = /(\w)\1/, ALT = /cat|dog|日本/g, OPT = /colou?r/i, NUMS = /\d+(?:\.\d+)?/g;
function escapeWith(re: RegExp, data: string): string {
  re.lastIndex = 0;
  if (!re.test(data)) return data;
  let s = "", last = 0;
  do {
    const index = re.lastIndex - 1;
    if (last !== index) s += data.substring(last, index);
    s += "&#" + data.charCodeAt(index) + ";";
    last = index + 1;
  } while (re.test(data));
  return s + data.substring(last);
}
function all(re: RegExp, s: string): string {
  const r: string[] = [];
  re.lastIndex = 0;
  let m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(s)) && k++ < 12) {
    r.push(m.index + ":" + m[0] + ":" + re.lastIndex + (m.groups ? ":" + j(m.groups) : ""));
    if (m[0] === "") re.lastIndex++;
  }
  return r.join(",") + "|" + re.lastIndex;
}
function once(s: string, n: number): void {
  out.push(n + " " + escapeWith(XML, s) + " " + escapeWith(NBSP, s));
  WS.lastIndex = 1; const w = WS.exec(s); out.push("y " + j(w) + " " + WS.lastIndex);
  out.push(all(WORDI, s), all(EMPTY, s.slice(0, 6)), j(DOTALL.exec(s)), all(LINE, s), all(NAMED, s), all(SURR, s));
  out.push(String(LONE.test(s)), all(HIGH, s), j(BACK.exec(s)), all(ALT, s), j(OPT.exec(s)), all(NUMS, s));
  out.push(j(s.split(/[,;]\s*/)), j(s.split(XML)), s.replace(HIGH, "[$&]"), s.replace(NUMS, (x) => String(+x * 2)), String(s.search(ALT)));
  out.push(j(s.match(NUMS)), j([...s.matchAll(NAMED)].map((m) => m.index + m[0])), s.replaceAll(XML, "_"));
}
const subjects = [
  "", "plain <b> & 'q' \"d\"", "Café <é> & “quotes” 😀 a<b", "a=1; b=日本; c=", "STRASSE straße K k Kelvin",
  "\ud83d lone \ude00 tail", "line1\nline二\nline3", "aa bb 日日 colour COLOR", "1.5 and 2 and 3.25   nbsp",
  "cat dog 日本 猫", "a\nb a b", "xx xxx 😀x",
];
for (let i = 0; i < subjects.length; i++) once(subjects[i], i);
for (let i = 0; i < subjects.length; i++) once(subjects[i] + "— " + subjects[(i + 5) % subjects.length], 100 + i);
const doc = subjects.join("\n");
for (let i = 0; i < doc.length; i += 29) once(doc.slice(i, i + 31), 200 + i);
let h = 0; for (const s of out) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
console.log(out.length, h);
console.log(out.join("\n"));

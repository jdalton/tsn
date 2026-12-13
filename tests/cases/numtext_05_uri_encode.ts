// encodeURIComponent / encodeURI: the unescaped character set follows the spec, non-ASCII is encoded as UTF-8,
// a lone surrogate code unit throws URIError. All 128 ASCII characters are checked one by one.
let ascii = "";
for (let c = 0; c < 0x80; c++) {
  const ch = String.fromCharCode(c);
  if (c % 8 === 0) ascii += "\n";
  ascii += " " + c.toString(16).padStart(2, "0") + ":" + encodeURIComponent(ch) + "/" + encodeURI(ch);
}
console.log("ASCII" + ascii);

// The boundary between escaping and not escaping
const marks: string[] = ["-", "_", ".", "!", "~", "*", "'", "(", ")", ";", "/", "?", ":", "@", "&", "=", "+", "$", ",", "#", "%", "[", "]", " ", "\\", "\"", "<", ">", "^", "`", "{", "|", "}"];
console.log("marks " + marks.map((m) => m + "=>" + encodeURIComponent(m) + "/" + encodeURI(m)).join(" "));

// Non-ASCII: one %XX per byte, uppercase
const cps: number[] = [0x80, 0xa0, 0xff, 0x100, 0x7ff, 0x800, 0x2028, 0x3000, 0x4e2d, 0xd7ff, 0xe000, 0xfffd, 0xffff, 0x10000, 0x1f600, 0x10ffff];
for (const cp of cps) {
  const s = cp >= 0x10000 ? String.fromCodePoint(cp) : String.fromCharCode(cp);
  const e = encodeURIComponent(s);
  const u = encodeURI(s);
  console.log("U+" + cp.toString(16) + " len=" + s.length + " => " + e + " | " + u + " | 往返 " + (decodeURIComponent(e) === s) + " " + (decodeURI(u) === s));
}

// Mixed: Chinese, emoji, reserved characters, spaces
const raws: string[] = ["中文", "a b&c=d", "😀/路径", "100%", "ümlaut é", "#@!$", "空格 和\t制表", "a+b=c", "?q=中 文#片段"];
for (const r of raws) {
  const enc = encodeURIComponent(r);
  const uri = encodeURI(r);
  console.log("[" + r + "] => " + enc + " | " + uri + " | 往返 " + (decodeURIComponent(enc) === r) + " " + (decodeURI(uri) === r));
}

// Non-string arguments are first converted via ToString
const vals: string[] = [String(42), String(true), String(false), String(null), String(undefined), String(1.5), String(-0)];
for (const v of vals) console.log("to-string " + v + " => " + encodeURIComponent(v));

// A lone surrogate code unit: throws URIError with message "URI malformed"
const lonesome: string[] = ["\ud800", "\udfff", "a\ud800b", "\ud800\ud800", "\udc00"];
for (const s of lonesome) {
  try {
    console.log("不该到这里 " + encodeURIComponent(s));
  } catch (e) {
    if (e instanceof URIError) console.log("URIError " + e.name + " | " + e.message);
    else if (e instanceof Error) console.log("别的 " + e.name);
  }
  try {
    console.log("不该到这里 " + encodeURI(s));
  } catch (e) {
    if (e instanceof URIError) console.log("URIError(encodeURI) " + e.message);
  }
}

// A valid surrogate pair (emoji) does not throw
console.log("pair " + encodeURIComponent("😀😀") + " " + encodeURIComponent("\ud83d\ude00"));

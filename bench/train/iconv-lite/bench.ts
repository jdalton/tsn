// iconv-lite: encode generated text to single-byte, UTF-16 / UTF-32 and multi-byte (Shift_JIS, GBK, EUC-KR, Big5) encodings
// and decode it back (BOM handling, unencodable characters), plus chunked decoding through the stateful decoder.
import iconv from "iconv-lite";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const latin = "àáâãäåæçèéêëìíîïñòóôõöøùúûüýÿ ÀÉÎÕÜ ß €", cyr = "абвгдежзийклмнопрстуфхцчшщъыьэюя АБВГД", jp = "こんにちは世界 カタカナ 日本語 漢字 東京 全角ＡＢＣ", zh = "你好世界 中文 编码 测试 汉字 简体 北京", ko = "안녕하세요 세계 한국어 서울", tw = "繁體中文 測試 編碼 臺北";
function pick(src: string, n: number): string { let s = ""; for (let i = 0; i < n; i++) s += rnd(4) == 0 ? word() + " " : src[rnd(src.length)]; return s; }
const cases: [string, string][] = [["latin1", latin], ["win1252", latin], ["iso-8859-15", latin], ["win1251", cyr], ["koi8-r", cyr], ["cp866", cyr], ["utf16le", jp], ["utf-16be", zh], ["utf32le", ko], ["utf8", jp + zh + "😀"],
  ["shift_jis", jp], ["euc-jp", jp], ["gbk", zh], ["gb18030", zh + jp], ["euc-kr", ko], ["big5", tw], ["cp437", "éèêëïîôö ░▒▓│┤╡ αßΓπΣ"], ["hex", latin], ["base64", jp]];
let h = 22, bytes = 0, same = 0, lossy = 0;
for (let i = 0; i < 10000; i++) {
  const [enc, src] = cases[i % cases.length];
  const t = pick(src, 60 + rnd(200));
  const buf = iconv.encode(t, enc, { addBOM: i % 7 == 0 });
  bytes += buf.length; let s = 0; for (let k = 0; k < buf.length; k += 3) s = (s * 33 + buf[k]) | 0; h = (h ^ s) | 0;
  const back = iconv.decode(buf, enc);
  if (back === t) same++; else h = hash(h, back);
  const wrong = iconv.encode(t + " ☃ 中 é я", i % 2 == 0 ? "ascii" : "win1251");
  for (let k = 0; k < wrong.length; k++) if (wrong[k] == 63) lossy++;
  if (i % 3 == 0) {
    const dec = iconv.getDecoder(enc); let out = "";
    for (let p = 0; p < buf.length; p += 7) out += dec.write(buf.subarray(p, p + 7));
    out += dec.end() ?? "";
    if (out === back) same++; else h = hash(h, enc);
    const e = iconv.getEncoder(enc); let n = 0;
    for (let p = 0; p < t.length; p += 5) n += e.write(t.slice(p, p + 5)).length;
    const last = e.end(); bytes += n + (last ? last.length : 0);
  }
}
console.log("bytes", bytes, "same", same, "lossy", lossy, "hash", h, iconv.encodingExists("sjis"), iconv.encodingExists("nope"));

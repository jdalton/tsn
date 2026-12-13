// Tests URLSearchParams.toString encoding: spaces are written as +, alphanumerics and * - . _ are untouched, and the rest are written as %XX from UTF-8 bytes.
const p = new URLSearchParams();
p.append("plain", "abcXYZ019");
p.append("safe", "*-._");
p.append("space", "a b  c");
p.append("plus", "1+1=2");
p.append("amp", "this&that");
p.append("percent", "100%");
p.append("punct", "!'()~");
p.append("slash", "a/b?c#d");
p.append("quote", "\"<>`");
p.append("中文", "值 一");
p.append("emoji", "😀");
p.append("line", "a\nb\tc");
p.append("", "empty-name");
p.append("empty-value", "");
for (const [k, v] of p) console.log(k, "=>", new URLSearchParams([[k, v]]).toString());
console.log(p.toString().length);

// How each ASCII character looks after encoding, counting three categories.
let same = 0;
let plus = 0;
let escaped = 0;
for (let c = 0; c < 128; c++) {
  const s = new URLSearchParams([["k", String.fromCharCode(c)]]).toString().slice(2);
  if (s === String.fromCharCode(c)) same++;
  else if (s === "+") plus++;
  else escaped++;
}
console.log(same, plus, escaped);

// Compare a hand-built query with one built via URLSearchParams.
function buildQuery(pairs: string[][]): string {
  return new URLSearchParams(pairs).toString();
}
console.log(buildQuery([["q", "c++ & c#"], ["lang", "zh-CN"], ["redirect", "https://example.com/a?b=1"]]));

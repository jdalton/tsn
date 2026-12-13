// Tests percent-encoding in the path: spaces and several symbols are encoded, already-encoded ones are not re-encoded, and non-ASCII is encoded as UTF-8 bytes.
function path(s: string): string {
  return new URL(s).pathname;
}

console.log(path("http://h/a b/c d"));
console.log(path("http://h/quote\"lt<gt>back`brace{}caret^"));
console.log(path("http://h/keep!$&'()*+,;=:@~-._[]|"));
console.log(path("http://h/already%20encoded%2Fslash%zz"));
console.log(path("http://h/percent%"));
console.log(path("http://h/日本語/ファイル.txt"));
console.log(path("http://h/café/naïve"));
console.log(path("http://h/emoji-😀"));
console.log(path("http://h/tab\there"));
console.log(path("http://h/%e4%b8%ad%E6%96%87"));

// Put each printable ASCII character into the path one at a time and count which ones get encoded.
let encoded = "";
let kept = 0;
for (let c = 33; c < 127; c++) {
  const ch = String.fromCharCode(c);
  if (ch === "/" || ch === "?" || ch === "#" || ch === "\\") continue;
  const p = path("http://h/x" + ch + "y");
  if (p === "/x" + ch + "y") kept++;
  else encoded += ch;
}
console.log("被编码的字符:", encoded, "原样保留:", kept);

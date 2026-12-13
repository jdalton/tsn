// Testing JSON.stringify's escaping of strings: quotes, backslashes, all control characters, DEL, line separators, non-ASCII text output as-is.
const hex = "0123456789abcdef";
function ctlChar(i: number): string {
  // Producing a control character using a \u escape
  return JSON.parse('"\\u00' + hex[Math.floor(i / 16)] + hex[i % 16] + '"') as string;
}
let ctl = "";
for (let i = 0; i < 32; i++) ctl += ctlChar(i);
console.log(JSON.stringify(ctl));
console.log(JSON.stringify(ctl).length);

for (let i = 0; i < 32; i++) {
  const ch = ctlChar(i);
  console.log(i, JSON.stringify(ch), JSON.stringify("a" + ch + "b").length);
}
console.log(JSON.stringify(ctlChar(127)).length, JSON.stringify(" "), JSON.stringify("/"), JSON.stringify("'"), JSON.stringify("`"));

const samples: string[] = [
  'plain', 'with "double" quotes', "with 'single' quotes", "back\\slash", "\\\\double", "tab\there", "line\nbreak", "cr\rlf\r\n",
  "mixed \"\\\n\t end", "café", "üñî", "中文", "日本語", "emoji 😀", " line sep ",
  "{\"json\":\"inside\"}", "[1,2]", "null", "true", "</script>", "\u0000nul", "a\u0007bell", "\u001fus", "\u007fdel\u0080",
];
for (const s of samples) {
  const out = JSON.stringify(s);
  const back: string = JSON.parse(out);
  console.log(out, back === s);
}

console.log(JSON.stringify({ "key with space": 1, "quote\"key": 2, "back\\key": 3, "new\nline": 4, "é": 5, "tab\tkey": 6 }));
const rec: Record<string, string> = {};
rec['a"b'] = 'c"d';
rec["x\\y"] = "z\\w";
rec["\n"] = "\t";
console.log(JSON.stringify(rec));
const recBack = JSON.parse(JSON.stringify(rec)) as Record<string, string>;
console.log(recBack['a"b'], recBack["x\\y"], recBack["\n"] === "\t", Object.keys(recBack).length);

const nested = JSON.stringify(JSON.stringify(JSON.stringify("q\"q")));
console.log(nested);
const un1: string = JSON.parse(nested);
const un2: string = JSON.parse(un1);
const un3: string = JSON.parse(un2);
console.log(un3, un3 === 'q"q');

// Template strings and `+` chains of parts of every short length (tsn2_cat_n's inline copy of 0-32 bytes, REPORT-v2mega
// round 3), numbers among them, two-byte strings, parts made by slicing (substring nodes) and long parts (ropes).
const alpha = "abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
let h = 0;
const sum = (s: string) => { for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length; };
let total = 0;
for (let a = 0; a <= 40; a++) for (let b = 0; b <= 40; b += 3) {
  const x = alpha.slice(0, a), y = alpha.slice(b % 7, b % 7 + b);
  total += sum(`<${x}|${y}>`) + sum(x + "-" + y + "-" + a + "." + b / 4);
}
console.log(total, h);
console.log(`[${alpha.slice(3, 20)}:${1.5}:${-0}:${1e21}:${NaN}:${"é".repeat(3)}:${"x".repeat(300).length}]`);
const parts: string[] = [];
for (let i = 0; i < 34; i++) parts.push(`${"ab".repeat(i)}${i}${"Ω".repeat(i % 3)}`);
console.log(parts.join(",").length, parts[33], parts[16], parts[1]);
const big = "q".repeat(400);
const r = `${big}|${alpha}|${big}|${12}`;
console.log(r.length, r.slice(395, 470));
let s = "";
for (let i = 0; i < 20; i++) s = `${s.length}:${alpha.slice(i, i + (i % 17))}`;
console.log(s);
// two strings joined by `+` (tsn2_str_cat: under 13 units one flat copy), parts of every length 0-12
let two = 0, th = 0;
const join2 = (p: string, q: string) => p + q;
for (let a = 0; a <= 12; a++) for (let b = 0; b <= 12; b++) { const j = join2(alpha.slice(0, a), alpha.slice(5, 5 + b)); two += j.length; for (let i = 0; i < j.length; i++) th = (th * 33 + j.charCodeAt(i)) | 0; }
console.log(two, th, join2("é", "abc"), join2("abc", "Ω"));

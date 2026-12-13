// Tests wrapping and aligning by code unit width: wrap mixed text every N code units (possibly in the middle of an emoji), and rejoining should equal the original.
function units(s: string): string {
  const parts: string[] = [];
  for (let i = 0; i < s.length; i++) parts.push(s.charCodeAt(i).toString(16));
  return parts.join(" ");
}
function wrap(s: string, width: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length; i += width) out.push(s.slice(i, i + width));
  return out;
}
const text = "一二三😀四五六😁七八九😂十abc🚀def";
for (let w = 1; w <= 7; w++) {
  const rows = wrap(text, w);
  let odd = 0;
  for (const r of rows) {
    const last = r.charCodeAt(r.length - 1);
    if (last >= 0xd800 && last <= 0xdbff) odd++;
  }
  console.log(w, rows.length, odd, rows.join("") === text, rows[rows.length - 1].length, rows.join("|").length);
}
const rows3 = wrap(text, 3);
console.log(units(rows3[1]), units(rows3[2]), rows3[1].length + rows3[2].length);
function center(s: string, width: number, fill: string): string {
  const total = width - s.length;
  if (total <= 0) return s;
  const left = Math.floor(total / 2);
  return fill.repeat(left) + s + fill.repeat(total - left);
}
console.log(center("标题", 10, "＝"), center("😀", 7, "·"), center("long title here", 6, "*"), center("é", 4, "·").length);
const table: string[][] = [["名称", "🍎苹果", "Crème"], ["数量", "12", "7"], ["产地", "山东", "Île-de-France"]];
const widths: number[] = [0, 0, 0];
for (const row of table) for (let c = 0; c < row.length; c++) if (row[c].length > widths[c]) widths[c] = row[c].length;
console.log(widths.join(","));
for (const row of table) {
  let line = "|";
  for (let c = 0; c < row.length; c++) line += " " + row[c].padEnd(widths[c], "　") + " |";
  console.log(line, line.length);
}
function truncate(s: string, max: number): string {
  return s.length <= max ? s : s.slice(0, max - 1) + "…";
}
console.log(truncate("很长很长的标题😀结尾", 6), truncate("短", 6), truncate("ab😀cd", 4).length, units(truncate("ab😀cd", 4)), truncate("ab😀cd", 5));

// Tests split: separators that are non-ASCII strings, emoji, and multiple characters, with a count limit; fragment lengths count in code units.
function show(parts: string[]): string {
  const out: string[] = [];
  for (const p of parts) out.push(p + "(" + p.length + ")");
  return out.join(" ");
}
console.log(show("红，橙，黄，绿".split("，")));
console.log(show("a→b→→c→".split("→")));
console.log(show("一🍡二🍡三".split("🍡")), show("一🍡二🍡三".split("🍡", 2)), show("一🍡二🍡三".split("🍡", 0)));
console.log(show("東京都・大阪府・京都府".split("・")), show("no separator".split("・")));
console.log(show("".split("、")), "".split("").length, show("、".split("、")), show("abc".split("abc")));
console.log(show("甲--乙--丙".split("--", 1)), show("甲--乙--丙".split("--", -1)), show("甲--乙--丙".split("--", 2.7)));
console.log(show("x😀y😀z".split("\uD83D")), show("x😀y😀z".split("\uDE00")), show("x😀y".split("😀")));
const csv = "姓名,城市,备注\n张三,北京,喜欢🍜\n李四,上海,“café” 常客\n王五,广州,";
const lines = csv.split("\n");
let cells = 0;
let widest = "";
for (const line of lines) {
  const cols = line.split(",");
  cells += cols.length;
  for (const c of cols) if (c.length > widest.length) widest = c;
}
console.log(lines.length, cells, widest, widest.length);
const words = "the quick  brown   fox".split(" ");
console.log(words.length, show(words));
console.log("whole".split("whole").length, "整个".split("不在里面")[0], "整个".split("不在里面").length);

// Tests includes / startsWith / endsWith: the forms with a position argument, positions counted in code units.
const s = "🚀启动：服务 α-节点 已就绪✅";
console.log(s.length);
console.log(s.includes("启动"), s.includes("🚀"), s.includes("节点", 9), s.includes("节点", 12), s.includes(""), s.includes("α-"));
console.log(s.startsWith("🚀"), s.startsWith("启动", 2), s.startsWith("启动", 1), s.startsWith("启动"), s.startsWith("", 100));
console.log(s.endsWith("✅"), s.endsWith("就绪", s.length - 1), s.endsWith("就绪"), s.endsWith("🚀", 2), s.endsWith("", 0));
console.log(s.startsWith("\uD83D"), s.startsWith("\uDE80", 1), s.startsWith("\uDE80启", 1), s.endsWith("\uD83D", 1), s.endsWith("\uDE80", 2));
console.log(s.includes("\uDE80"), s.includes("\uD83D", 1), s.includes("\uD83D启"), s.includes("\uDE80启"));
console.log(s.startsWith("启动", NaN), s.startsWith("🚀", -5), s.startsWith("启", 2.9), s.endsWith("🚀", NaN), s.endsWith("✅", 1000), s.endsWith("🚀启", 3.5));
const files: string[] = ["报告.pdf", "照片🌄.png", "笔记.md", "résumé.pdf", "データ.csv", "notes.MD"];
let pdf = 0;
let zh = 0;
const hits: string[] = [];
for (const f of files) {
  if (f.endsWith(".pdf")) pdf++;
  if (f.startsWith("报") || f.startsWith("照") || f.startsWith("笔")) zh++;
  if (f.includes("é") || f.includes("ー")) hits.push(f);
}
console.log(pdf, zh, hits.join(","));

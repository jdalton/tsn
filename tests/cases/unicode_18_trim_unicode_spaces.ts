// Tests the trim family: JavaScript-recognized whitespace such as full-width space, no-break space, line separators, and BOM must be removed; zero-width space does not count.
function show(s: string): string {
  return "[" + s + "]" + s.length;
}
console.log(show("  你好  ".trim()), show("　全角空格　".trim()), show(" nbsp ".trim()));
console.log(show("﻿BOM开头".trim()), show("行分隔  ".trim()), show("\t\n\v\f\r 混合 \t\n".trim()));
console.log(show("           窄空格   ".trim()));
console.log(show("​零宽不算​".trim()), show("\u0085NEL不算\u0085".trim()), show("᠎蒙古文分隔符不算".trim()));
console.log(show("　左边".trimStart()), show("　左边　".trimStart()), show("右边　".trimEnd()), show("　右边　".trimEnd()));
console.log(show("   ".trim()), show("　 ".trim()), show("".trim()), show("😀 ".trim()), show(" 😀".trimStart()));
console.log(show(" \uD83D ".trim()), show("　\uDE00　".trimEnd()));
const raw: string[] = ["　张三　", "\t李四\n", "  王五", "赵六 ", "﻿钱七"];
const clean: string[] = [];
let removed = 0;
for (const r of raw) {
  const t = r.trim();
  removed += r.length - t.length;
  clean.push(t);
}
console.log(clean.join("、"), removed);
console.log(Number("　 42  "), parseInt(" ７"), parseInt("　 99 元"), parseFloat("﻿3.5公斤"));

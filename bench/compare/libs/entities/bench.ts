import { decodeHTML, encodeHTML, escapeUTF8, encodeNonAsciiHTML } from "./src/index.js";

// 编码 / 解码一段约 7 KB 的混合文本（ASCII、实体、非 ASCII），300 轮（v1 时文本再长会变成平方级；v2 上 200 KB × 10 轮也正常，见 docs/REPORT-v2pristine.md）
const unit = "<p class=\"x\">Café &amp; crème — ©2024 “quotes” 😀 a<b & c>d</p>\n";
const text = unit.repeat(100);
const t0 = Date.now();
let n = 0;
for (let r = 0; r < 300; r++) {
  const e = encodeHTML(text);
  const d = decodeHTML(e);
  const u = escapeUTF8(text);
  const a = encodeNonAsciiHTML(text);
  n += e.length + d.length + u.length + a.length;
}
console.log(n);
console.error("ms", Date.now() - t0);

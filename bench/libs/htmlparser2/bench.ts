import { Parser } from "./src-tsn/src/Parser.js";

// 解析一段约 1.6 MB 的 HTML（属性、实体、注释、嵌套），数事件
const unit = "<div class='row' id=r1><span title=\"a &amp; b\">cell &amp; more &#x41;</span><!-- c --><a href='/x?y=1&z=2'>link</a><br/><p>text<b>bold</b></p></div>\n";
const big = unit.repeat(10000);
let opens = 0, texts = 0, attrs = 0, comments = 0;
const t0 = Date.now();
for (let round = 0; round < 15; round++) {
  const p = new Parser({
    onopentag: () => { opens++; },
    ontext: (t) => { texts += t.length; },
    onattribute: (n, v) => { attrs += n.length + v.length; },
    oncomment: () => { comments++; },
  });
  p.parseComplete(big);
}
console.log(opens, texts, attrs, comments);
console.error("ms", Date.now() - t0);

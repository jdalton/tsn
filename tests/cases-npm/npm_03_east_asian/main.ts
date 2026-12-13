// Following pi's tui's way of computing character width.
import { eastAsianWidth } from "get-east-asian-width";

const 字们 = "aZ中文한글ｶ😀 ";
let 合计 = 0;
for (const ch of 字们) {
  const w = eastAsianWidth(ch.codePointAt(0)!);
  合计 += w;
  console.log(ch + " " + w);
}
console.log("合计 " + 合计);

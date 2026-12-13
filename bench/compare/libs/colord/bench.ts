// Copied from the library directory; timing output moved from stdout to stderr so stdout is deterministic.
import { colord } from "./src/index";

// 解析 + 变换 + 输出，几种输入格式轮着来
const inputs = ["#336699", "rgb(0, 255, 128)", "hsl(240, 100%, 50%)", "#ff000080", "rgba(10, 20, 30, 0.5)", "hsla(120, 50%, 40%, 0.3)"];
const t0 = Date.now();
let acc = 0;
let s = "";
for (let i = 0; i < 200000; i++) {
  const c = colord(inputs[i % inputs.length]);
  const d = c.lighten(0.1).saturate(0.2).rotate(i % 360);
  s = d.toHex();
  acc += d.brightness() + s.length + d.toHsl().h + (d.isDark() ? 1 : 0);
  if (i % 7 === 0) acc += c.toRgbString().length + c.toHslString().length;
}
const t1 = Date.now();
console.log("acc", Math.round(acc), s);
console.error("ms", t1 - t0);

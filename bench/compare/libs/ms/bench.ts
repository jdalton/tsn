import { ms, type StringValue } from "./src/index.ts";

// 解析和格式化各 20 万次
const units = ["ms", "s", "m", "h", "d", "w", "y", " seconds", " minutes", " hours"];
const t0 = Date.now();
let sum = 0, len = 0;
for (let i = 0; i < 200000; i++) {
  sum += ms(`${(i % 97) / 4}${units[i % units.length]}` as StringValue);
  len += ms(i * 7919, { long: (i & 1) === 0 }).length;
}
console.log(sum, len);
console.error("ms", Date.now() - t0);

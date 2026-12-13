// tsn 和 Node 跑同一份：只输出校验值（时间在外面量），两边输出要逐字节一样。
import { format } from "./src/format/index.ts";
import { addDays } from "./src/addDays/index.ts";
import { differenceInDays } from "./src/differenceInDays/index.ts";
import { enUS } from "./src/locale/en-US/index.ts";

const base = Date.UTC(2021, 10, 6, 13, 5, 7, 42);

// 1. format：几种常见的格式串
const patterns = ["yyyy-MM-dd", "HH:mm:ss.SSS", "EEEE, MMMM do yyyy", "PPpp", "QQQ ww II"];
let fmtLen = 0;
let fmtHash = 0;
for (let i = 0; i < 40000; i++) {
  const d = new Date(base + i * 3_600_000 * 7);
  const s = format(d, patterns[i % patterns.length], { locale: enUS });
  fmtLen += s.length;
  fmtHash = (fmtHash * 31 + s.charCodeAt(s.length - 1)) % 1000000007;
}
console.log("format", fmtLen, fmtHash);

// 2. addDays
let addSum = 0;
for (let i = 0; i < 300000; i++) {
  const d = addDays(new Date(base + i * 1000), (i % 61) - 30);
  addSum = (addSum + d.getTime() / 86400000) % 1000000007;
}
console.log("addDays", Math.round(addSum));

// 3. differenceInDays
let diffSum = 0;
for (let i = 0; i < 300000; i++) {
  const a = new Date(base + i * 977_000);
  const b = new Date(base - i * 3_131_000);
  diffSum += differenceInDays(a, b);
}
console.log("differenceInDays", diffSum);

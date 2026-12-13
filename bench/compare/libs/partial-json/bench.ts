// 性能：模拟 LLM 流式输出的工具参数——一段约 200 KB 的 JSON，每多到一块就整段重新解析一次（pi 就是这么用的）
import { parse } from "./src/index.ts";

const parts: string[] = [];
for (let i = 0; i < 1500; i++) {
  parts.push(`{"id":${i},"name":"item-${i}","tags":["a${i % 7}","b${i % 11}"],"score":${(i * 37) % 1000 / 10},"ok":${i % 3 === 0}}`);
}
const full = `{"path":"src/main.ts","edits":[${parts.join(",")}],"note":"done \\u00e9"}`;
let acc = 0;
const t0 = Date.now();
// 每 97 个字符解析一次（2000 次左右的整段重解析）
for (let n = 1; n <= full.length; n += 97) {
  const v = parse(full.slice(0, n)) as { edits?: unknown[] };
  if (v && Array.isArray(v.edits)) acc += v.edits.length;
}
const whole = parse(full) as { edits: { score: number }[] };
let s = 0;
for (const e of whole.edits) s += e.score;
console.log(full.length, acc, s.toFixed(1));
console.error("partial-json " + (Date.now() - t0) + " ms");

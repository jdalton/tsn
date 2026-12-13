// Tests a multi-stage pipeline: split, parse and score each occupy one module, pipeline chains them, and main prints the stage result for each record.
import type { RawRecord, ScoredRecord } from "./types.ts";
import { runPipeline } from "./pipeline.ts";

const raws: RawRecord[] = [
  { seq: 1, text: "  键盘 | 3 | 120 " },
  { seq: 2, text: "鼠标|2|80" },
  { seq: 3, text: "显示器|1|900" },
  { seq: 4, text: "  |2|50" },
  { seq: 5, text: "耳机|0|200" },
  { seq: 6, text: "摄像头|2|abc" },
  { seq: 7, text: "支架|2.5|30" },
  { seq: 8, text: "硬盘|4|250" },
];

const result = runPipeline(raws);

for (const trace of result.traces) {
  console.log("记录 " + trace.split.seq + " 名称=" + trace.split.name);
  console.log(
    "  拆分: 数量文本=" + trace.split.qtyText +
      " 单价文本=" + trace.split.priceText,
  );
  const parseLine = trace.parsed.ok
    ? "通过"
    : "拒绝(" + trace.parsed.problem + ")";
  console.log(
    "  解析: " + parseLine + " qty=" + trace.parsed.qty +
      " price=" + trace.parsed.price,
  );
  console.log(
    "  计分: 金额=" + trace.scored.amount + " 等级=" + trace.scored.grade,
  );
}

let gradeA = 0;
let gradeB = 0;
let gradeC = 0;
for (const trace of result.traces) {
  if (trace.scored.grade === "A") gradeA += 1;
  else if (trace.scored.grade === "B") gradeB += 1;
  else if (trace.scored.grade === "C") gradeC += 1;
}

console.log("==== 汇总 ====");
console.log("记录 " + raws.length + " 接受 " + result.accepted.length + " 拒绝 " + result.rejected);
console.log("A/B/C " + gradeA + "/" + gradeB + "/" + gradeC);
console.log("金额合计 " + result.totalAmount);
console.log("接受金额校验 " + (result.totalAmount === 2420));

for (const row of result.accepted) {
  console.log(
    "接受 " + row.seq + " " + row.name + " " + row.amount + " 档=" + row.grade,
  );
}

let rejectedSeq: number[] = [];
for (const trace of result.traces) {
  if (trace.scored.grade === "rejected") rejectedSeq.push(trace.split.seq);
}
console.log("拒绝序号 " + rejectedSeq.join(","));

const high = result.accepted.filter((row: ScoredRecord) => row.amount >= 500);
console.log("高价记录 " + high.length + " 条");
console.log("均价 " + Math.floor(result.totalAmount / result.accepted.length));

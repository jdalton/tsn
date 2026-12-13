// Tests the registry and top-level side effects: registry first creates the table, the two processor modules register on import, and main then looks them up by name and calls them.
import { handlerCount, handlerNames, lookupHandler } from "./registry.ts";
import "./handlers_math.ts";
import "./handlers_text.ts";

interface Job {
  handler: string;
  input: string;
}

const jobs: Job[] = [
  { handler: "add", input: "1,2,3,4" },
  { handler: "mul", input: "2,3,4" },
  { handler: "upper", input: "raft" },
  { handler: "repeat", input: "3:ab" },
  { handler: "count", input: "模块注册表" },
  { handler: "add", input: "10,-4,6" },
  { handler: "repeat", input: "0:zz" },
  { handler: "div", input: "8,2" },
];

console.log("main 开始执行：应晚于 registry 与两个 handler 模块");
console.log("main 读到表大小 " + handlerCount());
console.log("main 读到名称 " + handlerNames().join(","));

let ok = 0;
let miss = 0;
let outputChars = 0;

for (const job of jobs) {
  const info = lookupHandler(job.handler);
  if (info === undefined) {
    miss += 1;
    console.log("查不到 " + job.handler + " 输入=" + job.input);
    continue;
  }
  const output = info.run(job.input);
  ok += 1;
  outputChars += output.length;
  console.log(
    "调用 " + info.name + " [" + info.label + "] " + job.input + " => " + output,
  );
}

console.log("任务 " + jobs.length + " 成功 " + ok + " 缺失 " + miss);
console.log("输出字符合计 " + outputChars);
console.log("表仍为 " + handlerCount() + " 项");

const names = handlerNames();
let checksum = 0;
for (let i = 0; i < names.length; i++) {
  checksum += (i + 1) * names[i].length;
}
console.log("名称校验和 " + checksum);
console.log("名称顺序 " + names.join(" > "));

const missing = lookupHandler("div");
console.log("缺失处理器为空 " + (missing === undefined));
if (missing !== undefined) {
  console.log("意外的处理器 " + missing.label);
}

const add = lookupHandler("add");
if (add !== undefined) {
  console.log("单独调用 add " + add.run("100,200,300"));
}

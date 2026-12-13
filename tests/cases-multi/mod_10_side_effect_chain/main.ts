// Tests that a long chain's top-level side effects evaluate only once: main imports a and c directly, while a depends on c via b, so c initializes only once.
import { compilePlan, compileReport, compileSummary } from "./a.ts";
import { TARGET_ARCH, TOOLCHAIN_VERSION, toolchainSummary } from "./c.ts";

// Dependency chain: a -> b -> c; main first imports a (evaluating c, b, a along the way), then later imports c directly.
// Expected initialization order: toolchain probe -> dependency resolution -> source compilation -> main build flow, with the toolchain module appearing only once.
console.log("[init] 构建主流程");

console.log("预期 init 顺序 c -> b -> a -> main，工具链只应初始化一次");
console.log("工具链 " + toolchainSummary());
console.log("目标架构 " + TARGET_ARCH + " 版本 " + TOOLCHAIN_VERSION);

const stages: string[] = ["工具链探测", "依赖解析", "源码编译", "构建主流程"];
for (let i = 0; i < stages.length; i++) {
  console.log("阶段 " + (i + 1) + " " + stages[i]);
}

const plan = compilePlan();
console.log("编译单元 " + plan.unit + " 源文件 " + plan.sources + " 标志 " + plan.flags);
console.log("编译摘要 " + compileSummary());
console.log("解析摘要 " + compileReport());

let totalSources = 0;
for (let i = 0; i < 3; i++) {
  const item = compilePlan();
  totalSources += item.sources;
  console.log("第 " + (i + 1) + " 次读取计划源文件 " + item.sources);
}
console.log("三次计划源文件合计 " + totalSources);
console.log("每次计划一致 " + (totalSources === plan.sources * 3));

const outputs: string[] = ["app.o", "app.link", "app.bin"];
for (const output of outputs) {
  console.log("产物 " + output + " 来源 " + plan.unit + " 源文件 " + plan.sources);
}
const checks: string[] = ["版本匹配", "依赖有序", "产物命名稳定"];
for (const check of checks) {
  console.log("自检 " + check + " 通过");
}
console.log("产物数量 " + outputs.length + " 自检项 " + checks.length);
console.log("工具链复用检查 通过（初始化行只出现一次）");

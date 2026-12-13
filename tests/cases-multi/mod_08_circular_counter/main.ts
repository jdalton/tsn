// Tests the register/query pattern with circular imports: handlers and workflow reference each other, and handlers are registered explicitly in main to avoid top-level TDZ.
import type { ApprovalHandler } from "./handlers.ts";
import { escalate, handlerCount, lookupHandler } from "./handlers.ts";
import { AUTO_LIMIT_CENTS, FINANCE_LIMIT_CENTS, setupWorkflow, submitForApproval, WORKFLOW_NAME } from "./workflow.ts";

const requests: number[] = [45000, 120000, 280000, 520000, 96000, 310000];

function formatYuan(cents: number): string {
  const yuan = Math.floor(cents / 100);
  const fen = cents % 100;
  const fenText = fen < 10 ? "0" + fen : "" + fen;
  return yuan + "." + fenText;
}

function totalRequestCents(): number {
  let total = 0;
  for (const request of requests) total += request;
  return total;
}

console.log("审批流 " + WORKFLOW_NAME);
console.log("注册前处理器数 " + handlerCount());
console.log(setupWorkflow());
console.log("注册后处理器数 " + handlerCount());
console.log("档位 自动上限 " + formatYuan(AUTO_LIMIT_CENTS) + " 元，财务上限 " + formatYuan(FINANCE_LIMIT_CENTS) + " 元");

const rules: string[] = [
  "不超过 " + formatYuan(AUTO_LIMIT_CENTS) + " 元：主管自动通过",
  "不超过 " + formatYuan(FINANCE_LIMIT_CENTS) + " 元：主管加财务复核",
  "超过 " + formatYuan(FINANCE_LIMIT_CENTS) + " 元：再上报总监签批",
];
console.log("审批规则");
for (const rule of rules) {
  console.log("  " + rule);
}

let direct = 0;
let escalated = 0;
for (let i = 0; i < requests.length; i++) {
  const result = submitForApproval(requests[i]);
  console.log("[" + (i + 1) + "] " + formatYuan(requests[i]) + " 元 => " + result);
  if (requests[i] > FINANCE_LIMIT_CENTS) escalated += 1;
  else direct += 1;
}

console.log("----------");
console.log("常规处理 " + direct + " 单，超限升级 " + escalated + " 单");
console.log("平均申请额 " + formatYuan(Math.floor(totalRequestCents() / requests.length)));
console.log("人工升级 " + escalate(520000, "超出部门预算"));
const missing: ApprovalHandler = lookupHandler("audit");
console.log("兜底查询 " + missing(12345));
console.log("最终处理器数 " + handlerCount());

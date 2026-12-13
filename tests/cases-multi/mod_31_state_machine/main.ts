// Tests cross-file enum-like objects and transition tables: states defines the states, transitions stores the rules, machine executes, and main runs a sequence of events.
import { OrderEvent, ruleCount } from "./transitions.ts";
import type { OrderState } from "./states.ts";
import { labelOf } from "./states.ts";
import { OrderMachine } from "./machine.ts";

function describeState(state: OrderState): string {
  return labelOf(state) + "(" + state + ")";
}

const normalFlow: OrderEvent[] = [
  OrderEvent.Submit,
  OrderEvent.Pay,
  OrderEvent.Ship,
  OrderEvent.Receive,
];

const cancelFlow: OrderEvent[] = [
  OrderEvent.Submit,
  OrderEvent.Pay,
  OrderEvent.Cancel,
  OrderEvent.Ship,
  OrderEvent.Cancel,
];

console.log("=== 订单状态机 ===");
console.log("规则总数 " + ruleCount());

console.log("-- 正常流程 --");
const machine = new OrderMachine("draft");
console.log("初始 " + describeState(machine.state));
for (const event of normalFlow) {
  console.log("可接受 " + event + " ? " + machine.canSend(event));
  const step = machine.send(event);
  if (step.ok) {
    console.log(
      "步骤 " + step.index + " " + describeState(step.from) + " --" + step.event + "--> " + describeState(step.to),
    );
  } else {
    console.log("步骤 " + step.index + " 失败 " + step.note);
  }
}
console.log("最终 " + describeState(machine.state) + " 终态 " + machine.finished());

console.log("-- 取消流程 --");
const cancelled = new OrderMachine("draft");
for (const event of cancelFlow) {
  const step = cancelled.send(event);
  if (step.ok) {
    console.log("步骤 " + step.index + " " + describeState(step.from) + " --" + step.event + "--> " + describeState(step.to));
  } else {
    console.log("步骤 " + step.index + " 失败 " + step.note);
  }
}
console.log("最终 " + describeState(cancelled.state) + " 终态 " + cancelled.finished());

console.log("-- 历史回放 --");
let accepted = 0;
let rejected = 0;
for (const step of machine.steps) {
  if (step.ok) accepted += 1;
  else rejected += 1;
  console.log("#" + step.index + " " + step.event + " " + step.note);
}
console.log("正常流程 接受 " + accepted + " 拒绝 " + rejected);

let shift = 0;
for (const step of cancelled.steps) {
  if (step.ok) shift += 1;
}
console.log("取消流程 成功迁移 " + shift + " 步，停在 " + labelOf(cancelled.state));

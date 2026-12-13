// Tests cross-file "enum-style objects": status uses as const to define states, and flow uses switch to consume the derived union type.
import { Status, STATUS_LABEL, STATUS_ORDER } from "./status.ts";
import { describeStatus, isTerminal, nextStatus, statusLabel } from "./flow.ts";

interface Order {
  id: string;
  status: Status;
  steps: number;
}

const orders: Order[] = [
  { id: "A-01", status: Status.Draft, steps: 0 },
  { id: "B-02", status: Status.Paid, steps: 0 },
  { id: "C-03", status: Status.Shipped, steps: 0 },
  { id: "D-04", status: Status.Cancelled, steps: 0 },
];

let totalSteps = 0;
let terminalCount = 0;

for (const order of orders) {
  console.log(order.id, "初始", describeStatus(order.status));
  while (!isTerminal(order.status) && order.steps < 4) {
    const before = order.status;
    order.status = nextStatus(before);
    order.steps += 1;
    totalSteps += 1;
    console.log(
      " ",
      STATUS_LABEL[before],
      "->",
      STATUS_LABEL[order.status],
      "第" + order.steps + "步",
    );
  }
  if (isTerminal(order.status)) terminalCount += 1;
  console.log(" ", order.id, "结束", describeStatus(order.status), "步数", order.steps);
}

console.log("订单数", orders.length, "总步数", totalSteps, "终态订单", terminalCount);

const labels: string[] = [];
for (const status of STATUS_ORDER) {
  labels.push(statusLabel(status));
}

console.log("状态链", labels.join(" > "));
console.log("状态数", STATUS_ORDER.length, "首个", labels[0], "末个", labels[labels.length - 1]);

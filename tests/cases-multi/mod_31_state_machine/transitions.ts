// Transition table module: centrally declares the allowed transitions of the order state machine, mapping "start state + event" to a target state.
import type { OrderState } from "./states.ts";
import { OrderState as S } from "./states.ts";

export const OrderEvent = {
  Submit: "submit",
  Pay: "pay",
  Ship: "ship",
  Receive: "receive",
  Cancel: "cancel",
} as const;

export type OrderEvent = (typeof OrderEvent)[keyof typeof OrderEvent];

export interface TransitionRule {
  from: OrderState;
  on: OrderEvent;
  to: OrderState;
  note: string;
}

const RULES: TransitionRule[] = [
  { from: S.Draft, on: OrderEvent.Submit, to: S.Reserved, note: "库存预留成功" },
  { from: S.Reserved, on: OrderEvent.Pay, to: S.Paid, note: "支付到账" },
  { from: S.Paid, on: OrderEvent.Ship, to: S.Shipped, note: "仓库出库" },
  { from: S.Shipped, on: OrderEvent.Receive, to: S.Closed, note: "客户签收" },
  { from: S.Draft, on: OrderEvent.Cancel, to: S.Cancelled, note: "草稿直接取消" },
  { from: S.Reserved, on: OrderEvent.Cancel, to: S.Cancelled, note: "释放预留库存" },
  { from: S.Paid, on: OrderEvent.Cancel, to: S.Cancelled, note: "原路退款" },
];

export function findTransition(from: OrderState, on: OrderEvent): TransitionRule | null {
  for (const rule of RULES) {
    if (rule.from === from && rule.on === on) return rule;
  }
  return null;
}

export function ruleCount(): number {
  return RULES.length;
}

export function eventNames(): OrderEvent[] {
  return [OrderEvent.Submit, OrderEvent.Pay, OrderEvent.Ship, OrderEvent.Receive, OrderEvent.Cancel];
}

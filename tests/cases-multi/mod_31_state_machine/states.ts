// State module: defines order states with an as const object plus a union type, and centrally provides display names and terminal-state checks.
export const OrderState = {
  Draft: "draft",
  Reserved: "reserved",
  Paid: "paid",
  Shipped: "shipped",
  Closed: "closed",
  Cancelled: "cancelled",
} as const;

export type OrderState = (typeof OrderState)[keyof typeof OrderState];

const LABELS: Record<OrderState, string> = {
  draft: "草稿",
  reserved: "已预留",
  paid: "已付款",
  shipped: "已发货",
  closed: "已关闭",
  cancelled: "已取消",
};

export function labelOf(state: OrderState): string {
  return LABELS[state];
}

export function isFinal(state: OrderState): boolean {
  return state === OrderState.Closed || state === OrderState.Cancelled;
}

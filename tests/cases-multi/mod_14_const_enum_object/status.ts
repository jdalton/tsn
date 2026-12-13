// Order status constants module: uses an as const object to simulate an enum, deriving a union type from the object's values.
export const Status = {
  Draft: "draft",
  Paid: "paid",
  Shipped: "shipped",
  Delivered: "delivered",
  Cancelled: "cancelled",
} as const;

export type Status = typeof Status[keyof typeof Status];

export const STATUS_LABEL: Record<Status, string> = {
  draft: "草稿",
  paid: "已支付",
  shipped: "已发货",
  delivered: "已签收",
  cancelled: "已取消",
};

export const STATUS_ORDER: Status[] = [
  Status.Draft,
  Status.Paid,
  Status.Shipped,
  Status.Delivered,
];

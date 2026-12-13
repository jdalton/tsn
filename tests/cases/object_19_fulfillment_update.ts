// Tests object-array updates for order fulfillment: split orders by warehouse, mark packed, and total the item count.
interface FulfillItem {
  sku: string;
  qty: number;
  warehouse: string;
  packed: boolean;
}

interface FulfillOrder {
  orderId: number;
  items: FulfillItem[];
  priority?: boolean;
}

const orders: FulfillOrder[] = [
  {
    orderId: 501,
    priority: true,
    items: [
      { sku: "A", qty: 2, warehouse: "east", packed: false },
      { sku: "B", qty: 1, warehouse: "west", packed: false },
    ],
  },
  {
    orderId: 502,
    items: [
      { sku: "C", qty: 4, warehouse: "east", packed: false },
      { sku: "D", qty: 3, warehouse: "east", packed: false },
    ],
  },
  {
    orderId: 503,
    priority: false,
    items: [
      { sku: "E", qty: 1, warehouse: "west", packed: false },
    ],
  },
];

function packWarehouse(order: FulfillOrder, warehouse: string): number {
  let packed = 0;
  for (const item of order.items) {
    if (item.warehouse === warehouse && !item.packed) {
      item.packed = true;
      packed += item.qty;
    }
  }
  return packed;
}

let eastUnits = 0;
let westUnits = 0;
let priorityOrders = 0;
let totalUnits = 0;
for (const order of orders) {
  if (order.priority === true) priorityOrders++;
  const e = packWarehouse(order, "east");
  const w = packWarehouse(order, "west");
  eastUnits += e;
  westUnits += w;
  let remaining = 0;
  let itemCount = 0;
  for (const item of order.items) {
    itemCount++;
    if (!item.packed) remaining += item.qty;
  }
  totalUnits += e + w;
  const flag = order.priority === true ? "P" : "-";
  console.log("order " + order.orderId + " " + flag + " items " + itemCount + " east " + e + " west " + w + " open " + remaining);
}
console.log("units " + totalUnits + " east " + eastUnits + " west " + westUnits + " priority " + priorityOrders);
console.log("orders " + orders.length + " check " + (totalUnits === 11));

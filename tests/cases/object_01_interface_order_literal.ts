// Tests interface definitions and object literals: build order records and total amounts line by line.
interface OrderLine {
  sku: string;
  quantity: number;
  unitPrice: number;
  gift: boolean;
}

interface Order {
  id: number;
  customer: string;
  lines: OrderLine[];
}

function lineTotal(line: OrderLine): number {
  if (line.gift) return 0;
  return line.quantity * line.unitPrice;
}

const orderA: Order = {
  id: 1001,
  customer: "alice",
  lines: [
    { sku: "A-1", quantity: 2, unitPrice: 15, gift: false },
    { sku: "B-2", quantity: 1, unitPrice: 80, gift: false },
    { sku: "C-3", quantity: 5, unitPrice: 4, gift: true },
  ],
};

const orderB: Order = {
  id: 1002,
  customer: "bob",
  lines: [
    { sku: "A-1", quantity: 3, unitPrice: 15, gift: false },
    { sku: "D-4", quantity: 2, unitPrice: 42, gift: false },
  ],
};

const orders: Order[] = [orderA, orderB];
let grandTotal = 0;
let unitCount = 0;
let giftLines = 0;
for (const order of orders) {
  let orderTotal = 0;
  for (const line of order.lines) {
    orderTotal += lineTotal(line);
    unitCount += line.quantity;
    if (line.gift) giftLines++;
  }
  grandTotal += orderTotal;
  console.log("order " + order.id + " total " + orderTotal);
}
console.log("orders " + orders.length + " units " + unitCount + " gifts " + giftLines);
console.log("grand " + grandTotal + " avg " + (grandTotal / orders.length));

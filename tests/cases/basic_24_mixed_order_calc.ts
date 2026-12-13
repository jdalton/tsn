// Test order-summary computation mixing arithmetic, comparison, logical, and ternary operations.
interface Order {
  id: number;
  qty: number;
  price: number;
  vip: boolean;
}

function makeOrder(i: number): Order {
  return {
    id: i,
    qty: (i * 7) % 13,
    price: 5 + (i * 3) % 20,
    vip: i % 4 === 0,
  };
}

function totalOf(order: Order): number {
  let total = order.qty * order.price;
  if (order.qty >= 10) {
    total *= 0.9;
  } else if (order.qty >= 5) {
    total *= 0.95;
  }
  if (order.vip && total > 100) {
    total -= 10;
  }
  return total;
}

let revenue = 0;
let vipRevenue = 0;
let bigOrders = 0;
let paidOrders = 0;
for (let i = 1; i <= 50; i++) {
  const order = makeOrder(i);
  const total = totalOf(order);
  revenue += total;
  if (order.vip) {
    vipRevenue += total;
  }
  if (total > 100) {
    bigOrders++;
  }
  if (order.qty > 0) {
    paidOrders++;
  }
}
console.log("revenue", revenue);
console.log("vip", vipRevenue, "big", bigOrders, "paid", paidOrders);

const sample = makeOrder(12);
const label = sample.vip ? "vip" : "normal";
console.log("sample", sample.id, sample.qty, sample.price, label, totalOf(sample));

// Testing generic functions: use the three higher-order generic tools map/filter/fold to process a list of orders and aggregate.
interface Order {
  id: number;
  region: string;
  amount: number;
  active: boolean;
}

function mapItems<T, U>(items: T[], fn: (item: T, index: number) => U): U[] {
  const out: U[] = [];
  for (let i = 0; i < items.length; i++) {
    out.push(fn(items[i], i));
  }
  return out;
}

function filterItems<T>(items: T[], keep: (item: T) => boolean): T[] {
  const out: T[] = [];
  for (const item of items) {
    if (keep(item)) out.push(item);
  }
  return out;
}

function foldItems<T, A>(items: T[], init: A, step: (acc: A, item: T) => A): A {
  let acc = init;
  for (const item of items) {
    acc = step(acc, item);
  }
  return acc;
}

function sumNumbers(values: number[]): number {
  return foldItems(values, 0, (acc, value) => acc + value);
}

function makeOrders(count: number): Order[] {
  const orders: Order[] = [];
  for (let i = 0; i < count; i++) {
    const mod = i % 3;
    orders.push({
      id: 1000 + i,
      region: mod === 0 ? "east" : mod === 1 ? "west" : "north",
      amount: (i * 37) % 500,
      active: i % 4 !== 0,
    });
  }
  return orders;
}

const orders = makeOrders(240);
const active = filterItems(orders, (order) => order.active);
const east = filterItems(active, (order) => order.region === "east");
const labels = mapItems(east, (order, index) => order.region + "-" + (index % 10) + "-" + order.id);
const amounts = mapItems(east, (order) => order.amount);
const total = sumNumbers(amounts);
const maxAmount = foldItems(amounts, 0, (acc, value) => (value > acc ? value : acc));
const firstLabel = labels.length > 0 ? labels[0] : "none";
const activeIds = mapItems(active, (order) => order.id);
console.log("orders", orders.length, "active", active.length, "east", east.length);
console.log("total", total, "max", maxAmount, "first", firstLabel);
console.log("activeChecksum", sumNumbers(activeIds));
console.log("labelAt7", labels[7], "tail", labels[labels.length - 1]);

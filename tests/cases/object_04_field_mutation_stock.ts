// Tests field mutation: apply stock-in, price adjustment, and sale updates to inventory records.
interface StockItem {
  sku: string;
  quantity: number;
  price: number;
  active: boolean;
}

const items: StockItem[] = [
  { sku: "KB-1", quantity: 4, price: 49, active: true },
  { sku: "MS-2", quantity: 0, price: 25, active: false },
  { sku: "HD-3", quantity: 7, price: 89, active: true },
  { sku: "CB-4", quantity: 12, price: 9, active: true },
];

function restock(item: StockItem, amount: number): void {
  item.quantity = item.quantity + amount;
  item.active = item.quantity > 0;
}

function sell(item: StockItem, amount: number): boolean {
  if (item.quantity < amount) return false;
  item.quantity = item.quantity - amount;
  if (item.quantity === 0) item.active = false;
  return true;
}

function reprice(item: StockItem, next: number): void {
  item.price = next;
}

const before = items[0].quantity + items[1].quantity + items[2].quantity + items[3].quantity;
restock(items[1], 5);
const okA = sell(items[0], 2);
const okB = sell(items[2], 9);
reprice(items[3], 11);
if (items[3].price > 10) items[3].active = true;

let totalUnits = 0;
let value = 0;
let activeCount = 0;
for (const item of items) {
  totalUnits += item.quantity;
  value += item.quantity * item.price;
  if (item.active) activeCount++;
  console.log("sku " + item.sku + " qty " + item.quantity + " price " + item.price + " active " + item.active);
}
console.log("before " + before + " after " + totalUnits + " value " + value + " active " + activeCount);
console.log("soldOk " + okA + " oversized " + okB + " kbLeft " + items[0].quantity);

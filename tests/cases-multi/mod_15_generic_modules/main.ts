// Tests cross-file generics: collection and pair provide generic utilities, and main instantiates them with concrete types such as warehouse, product and sale.
import type { Product, Sale, Warehouse } from "./models.ts";
import { countBy, distinctBy, groupBy, sumBy } from "./collection.ts";
import { mapPair, pair, swapPair, zip } from "./pair.ts";

const warehouses: Warehouse[] = [
  { id: "WH-A", city: "上海", capacity: 500 },
  { id: "WH-B", city: "成都", capacity: 320 },
  { id: "WH-C", city: "广州", capacity: 260 },
];

const products: Product[] = [
  { sku: "P-1", name: "键盘", category: "外设", unitPrice: 19900 },
  { sku: "P-2", name: "显示器", category: "显示", unitPrice: 89000 },
  { sku: "P-3", name: "鼠标", category: "外设", unitPrice: 7900 },
  { sku: "P-4", name: "支架", category: "配件", unitPrice: 12900 },
];

const sales: Sale[] = [
  { sku: "P-1", warehouseId: "WH-A", units: 12 },
  { sku: "P-2", warehouseId: "WH-A", units: 5 },
  { sku: "P-3", warehouseId: "WH-B", units: 20 },
  { sku: "P-1", warehouseId: "WH-B", units: 7 },
  { sku: "P-4", warehouseId: "WH-C", units: 9 },
  { sku: "P-2", warehouseId: "WH-C", units: 4 },
  { sku: "P-3", warehouseId: "WH-A", units: 15 },
];

const productIndex: Record<string, Product> = {};
for (const product of products) {
  productIndex[product.sku] = product;
}

const byWarehouse = groupBy(sales, (sale) => sale.warehouseId);
const warehouseIds = Object.keys(byWarehouse).sort();
let revenueTotal = 0;

for (const id of warehouseIds) {
  const rows: Sale[] = byWarehouse[id];
  const units = sumBy(rows, (sale) => sale.units);
  const revenue = sumBy(rows, (sale) => sale.units * productIndex[sale.sku].unitPrice);
  revenueTotal += revenue;
  const warehouse = warehouses.find((item) => item.id === id);
  const capacity = warehouse === undefined ? 0 : warehouse.capacity;
  console.log(id, "行数", rows.length, "件数", units, "金额", revenue, "容量占用", Math.floor((units * 100) / capacity) + "%");
}

const categoryCount = countBy(products, (product) => product.category);
const categories = Object.keys(categoryCount).sort();
for (const category of categories) {
  console.log("品类", category, "货品数", categoryCount[category]);
}

const uniqueSkus = distinctBy(sales, (sale) => sale.sku);
const skuPair = pair(uniqueSkus.length, revenueTotal);
console.log("去重 SKU", skuPair.first, "总金额", skuPair.second);
const swapped = swapPair(skuPair);
console.log("交换后", swapped.first, swapped.second);

const labels = zip(warehouses, products);
for (const item of labels) {
  console.log("配对", mapPair(item, (w, p) => w.city + " -> " + p.name));
}
console.log("配对行数", labels.length);

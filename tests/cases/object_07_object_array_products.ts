// Tests arrays of objects: filter products by category and tally count, average price, and the most expensive item.
interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
}

const products: Product[] = [
  { id: 1, name: "keyboard", category: "input", price: 49 },
  { id: 2, name: "mouse", category: "input", price: 25 },
  { id: 3, name: "monitor", category: "display", price: 180 },
  { id: 4, name: "webcam", category: "input", price: 60 },
  { id: 5, name: "laptop", category: "compute", price: 900 },
  { id: 6, name: "dock", category: "input", price: 120 },
  { id: 7, name: "panel", category: "display", price: 240 },
  { id: 8, name: "tablet", category: "compute", price: 350 },
];

function pick(items: Product[], category: string): Product[] {
  const out: Product[] = [];
  for (const item of items) {
    if (item.category === category) out.push(item);
  }
  return out;
}

function sumPrice(items: Product[]): number {
  let sum = 0;
  for (const item of items) sum += item.price;
  return sum;
}

function priciest(items: Product[]): Product {
  let best = items[0];
  for (const item of items) {
    if (item.price > best.price) best = item;
  }
  return best;
}

const input = pick(products, "input");
const display = pick(products, "display");
const compute = pick(products, "compute");
const groups: Product[][] = [input, display, compute];
for (const group of groups) {
  const total = sumPrice(group);
  const top = priciest(group);
  console.log("group " + group[0].category + " n " + group.length + " sum " + total + " avg " + (total / group.length) + " top " + top.name);
}
console.log("all " + products.length + " value " + sumPrice(products));
console.log("expensive " + priciest(products).name + " " + priciest(products).price);

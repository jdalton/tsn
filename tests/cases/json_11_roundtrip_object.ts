// Testing object round-trips: JSON.parse(JSON.stringify(x)) compared item by item with the original, and output again must be identical.
interface Dim { w: number; h: number }
interface Item { sku: string; price: number; inStock: boolean; dim: Dim; tags: string[]; note: string | null }

function sameDim(a: Dim, b: Dim): boolean {
  return a.w === b.w && a.h === b.h;
}

function sameItem(a: Item, b: Item): boolean {
  if (a.sku !== b.sku || a.price !== b.price || a.inStock !== b.inStock || a.note !== b.note) return false;
  if (!sameDim(a.dim, b.dim) || a.tags.length !== b.tags.length) return false;
  for (let i = 0; i < a.tags.length; i++) if (a.tags[i] !== b.tags[i]) return false;
  return true;
}

function clone(x: Item): Item {
  return JSON.parse(JSON.stringify(x)) as Item;
}

const items: Item[] = [
  { sku: "A-1", price: 9.99, inStock: true, dim: { w: 1, h: 2 }, tags: ["new", "sale"], note: null },
  { sku: "B\"2", price: 0, inStock: false, dim: { w: 0.5, h: 1e-3 }, tags: [], note: "fragile\nhandle with care" },
  { sku: "", price: -12.5, inStock: true, dim: { w: 1e21, h: 123456789.125 }, tags: ["x"], note: "" },
];

for (const it of items) {
  const text = JSON.stringify(it);
  const back = clone(it);
  console.log(text);
  console.log(sameItem(it, back), JSON.stringify(back) === text, back !== it);
}

const first = clone(items[0]);
first.price = 1;
first.tags.push("changed");
first.dim.w = 100;
console.log(items[0].price, items[0].tags.length, items[0].dim.w, first.price, first.tags.length, first.dim.w);
console.log(sameItem(items[0], first));

const pretty = JSON.stringify(items[1], null, 2);
const fromPretty = JSON.parse(pretty) as Item;
console.log(sameItem(items[1], fromPretty), JSON.stringify(fromPretty, null, 2) === pretty);

const all = JSON.parse(JSON.stringify(items)) as Item[];
let same = 0;
for (let i = 0; i < items.length; i++) if (sameItem(items[i], all[i])) same++;
console.log(all.length, same, JSON.stringify(all) === JSON.stringify(items));

let rounds = items[2];
for (let i = 0; i < 5; i++) rounds = clone(rounds);
console.log(sameItem(items[2], rounds), JSON.stringify(rounds));

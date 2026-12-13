// Tests building object literals conditionally: produce product display records based on stock and promotion flags.
interface StockRow {
  id: number;
  title: string;
  stock: number;
  basePrice: number;
  featured: boolean;
}

interface DisplayCard {
  id: number;
  title: string;
  price: number;
  buyable: boolean;
  badge: string;
  note?: string;
}

function makeCard(row: StockRow): DisplayCard {
  const buyable = row.stock > 0;
  let price = row.basePrice;
  if (row.featured) price = price - 5;
  let badge = "normal";
  if (row.stock === 0) badge = "soldout";
  else if (row.featured) badge = "featured";
  const card: DisplayCard = {
    id: row.id,
    title: row.title,
    price: price,
    buyable: buyable,
    badge: badge,
  };
  if (!buyable) card.note = "restocking";
  return card;
}

const rows: StockRow[] = [
  { id: 1, title: "keyboard", stock: 6, basePrice: 49, featured: false },
  { id: 2, title: "mouse", stock: 0, basePrice: 25, featured: false },
  { id: 3, title: "monitor", stock: 2, basePrice: 180, featured: true },
  { id: 4, title: "dock", stock: 0, basePrice: 120, featured: true },
  { id: 5, title: "cable", stock: 30, basePrice: 8, featured: false },
];

let buyableCount = 0;
let value = 0;
let featuredVisible = 0;
for (const row of rows) {
  const card = makeCard(row);
  if (card.buyable) {
    buyableCount++;
    value += card.price;
  }
  if (card.badge === "featured") featuredVisible++;
  const note = card.note !== undefined ? card.note : "none";
  console.log("card " + card.id + " " + card.title + " price " + card.price + " buy " + card.buyable + " " + card.badge + " " + note);
}
console.log("buyable " + buyableCount + " value " + value + " featured " + featuredVisible + " rows " + rows.length);

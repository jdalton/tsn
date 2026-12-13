// Tests updating an array of objects with the spread operator: a new record is produced and the old array stays unchanged.
interface CartItem {
  id: number;
  title: string;
  qty: number;
  price: number;
}

const cart: CartItem[] = [
  { id: 1, title: "keyboard", qty: 1, price: 49 },
  { id: 2, title: "mouse", qty: 2, price: 25 },
  { id: 3, title: "monitor", qty: 1, price: 180 },
];

function bump(items: CartItem[], id: number, delta: number): CartItem[] {
  const out: CartItem[] = [];
  for (const item of items) {
    if (item.id === id) {
      out.push({ ...item, qty: item.qty + delta });
    } else {
      out.push(item);
    }
  }
  return out;
}

function withPrice(items: CartItem[], id: number, price: number): CartItem[] {
  const out: CartItem[] = [];
  for (const item of items) {
    if (item.id === id) {
      out.push({ ...item, price });
    } else {
      out.push(item);
    }
  }
  return out;
}

function total(items: CartItem[]): number {
  let sum = 0;
  for (const item of items) sum += item.qty * item.price;
  return sum;
}

const bumped = bump(cart, 2, 3);
const repriced = withPrice(bumped, 3, 150);
const pinned = [...repriced, { id: 4, title: "cable", qty: 5, price: 8 }];
console.log("cartTotal " + total(cart) + " cartMouse " + cart[1].qty);
console.log("bumpedTotal " + total(bumped) + " mouse " + bumped[1].qty);
console.log("repricedTotal " + total(repriced) + " monitor " + repriced[2].price);
console.log("pinnedTotal " + total(pinned) + " lines " + pinned.length);
console.log("sameCart " + (cart[1].qty === 2) + " sameArray " + (cart !== bumped));

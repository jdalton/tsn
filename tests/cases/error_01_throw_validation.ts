// Test throw: when validating orders, throw an Error and throw a string respectively, catching each and tallying by thrown type.
interface Order {
  id: number;
  qty: number;
  price: number;
}

const orders: Order[] = [];
for (let i = 0; i < 24; i++) {
  const qty = ((i * 7) % 11) - 2;
  const price = 20 + ((i * 13) % 40) + (i % 5 === 0 ? 0.5 : 0);
  orders.push({ id: 100 + i, qty: qty, price: price });
}

function check(o: Order): number {
  if (o.qty < 0) {
    throw new Error("negative qty for order " + o.id + ": " + o.qty);
  }
  if (o.price % 1 !== 0) {
    throw "fractional price for order " + o.id;
  }
  if (o.qty === 0) {
    throw "empty qty for order " + o.id;
  }
  return o.qty * o.price;
}

let ok = 0;
let errorThrows = 0;
let stringThrows = 0;
let total = 0;
let rejectedQty = 0;
let firstError = "";
let firstString = "";

for (const o of orders) {
  try {
    total += check(o);
    ok++;
  } catch (e) {
    if (e instanceof Error) {
      errorThrows++;
      if (firstError === "") firstError = e.message;
    } else {
      stringThrows++;
      if (firstString === "") firstString = String(e);
    }
    rejectedQty += o.qty;
    console.log("reject", o.id, o.qty);
  }
}

console.log("orders", orders.length, "ok", ok, "total", total);
console.log("errorThrows", errorThrows, "stringThrows", stringThrows);
console.log("firstError", firstError);
console.log("firstString", firstString);
console.log("rejectedQty", rejectedQty, "allHandled", ok + errorThrows + stringThrows === orders.length);

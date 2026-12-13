// Tests objects as function arguments: compute subtotal, shipping, and amount due from an invoice object.
interface InvoiceLine {
  name: string;
  qty: number;
  price: number;
}

interface Invoice {
  id: number;
  region: string;
  express: boolean;
  lines: InvoiceLine[];
}

function subtotal(inv: Invoice): number {
  let sum = 0;
  for (const line of inv.lines) {
    sum += line.qty * line.price;
  }
  return sum;
}

function shipping(inv: Invoice, goods: number): number {
  let fee = inv.region === "west" ? 12 : 6;
  if (inv.express) fee = fee + 8;
  if (goods >= 100) fee = fee - 4;
  return fee;
}

function payable(inv: Invoice): number {
  const goods = subtotal(inv);
  return goods + shipping(inv, goods);
}

const invA: Invoice = {
  id: 1,
  region: "west",
  express: true,
  lines: [
    { name: "cpu", qty: 2, price: 60 },
    { name: "fan", qty: 1, price: 15 },
  ],
};

const invB: Invoice = {
  id: 2,
  region: "east",
  express: false,
  lines: [
    { name: "case", qty: 1, price: 40 },
    { name: "cable", qty: 3, price: 8 },
  ],
};

const invoices: Invoice[] = [invA, invB];
let grand = 0;
for (const inv of invoices) {
  const goods = subtotal(inv);
  const fee = shipping(inv, goods);
  const due = payable(inv);
  grand += due;
  console.log("invoice " + inv.id + " goods " + goods + " ship " + fee + " due " + due);
}
console.log("grand " + grand + " count " + invoices.length);
console.log("check " + (payable(invB) === 70) + " express " + invB.express);

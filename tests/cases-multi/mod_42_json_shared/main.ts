// Tests JSON in a multi-file program: the types, encode/decode functions and classes are all in other modules, used in the entry file.
import { Ledger, type Order, orderTotal } from "./model.ts";
import * as store from "./store.ts";

const orders: Order[] = [
  { id: 1, customer: "ann", items: [{ sku: "A", qty: 2, price: 1.5 }, { sku: "B", qty: 1, price: 10 }], paid: true },
  { id: 2, customer: "bob", items: [], paid: false, coupon: "HALF" },
  { id: 3, customer: "cy", items: [{ sku: "C", qty: 10, price: 0.25 }], paid: true },
];

const saved = store.saveAll(orders);
console.log(saved);

const loaded = store.loadAll(saved + "\n{broken\n\n" + '{"id":4,"customer":"dee","items":[],"paid":true}' + "\n[1,2");
console.log(loaded.orders.length, loaded.errors.length);
for (const e of loaded.errors) console.log(" ", e);
for (const o of loaded.orders) console.log(o.id, o.customer, orderTotal(o), o.paid, o.coupon ?? "-");

const ledger = new Ledger("main");
for (const o of loaded.orders) ledger.add(o);
console.log(ledger.total(), JSON.stringify(ledger).length);
console.log(store.describe(ledger.entries[1]));
console.log(store.describe({ label: ledger.label, count: ledger.entries.length }));
const extra: Order = { id: 4, customer: "dee", items: [], paid: true };
orders.push(extra);
console.log(JSON.stringify(loaded.orders) === JSON.stringify(orders));

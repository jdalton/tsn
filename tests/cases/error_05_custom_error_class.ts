// Test a custom Error subclass: throw MyError on inventory validation failure, then read name/message after catching and tally the remaining stock.
class MyError extends Error {
  constructor(msg: string) {
    super(msg);
    this.name = "MyError";
  }
}

interface Stock {
  sku: string;
  qty: number;
  reserved: number;
}

const stocks: Stock[] = [];
for (let i = 0; i < 18; i++) {
  const sku = i % 7 === 3 ? "" : "SKU-" + (200 + i);
  stocks.push({ sku: sku, qty: 20 + ((i * 9) % 60), reserved: (i * 5) % 25 });
}

function reserve(s: Stock, want: number): number {
  if (s.sku.length === 0) {
    throw new MyError("missing sku at index");
  }
  if (want <= 0) {
    throw new MyError("bad request " + want);
  }
  if (s.qty - s.reserved < want) {
    throw new MyError("short stock " + s.sku + ":" + (s.qty - s.reserved));
  }
  return s.qty - s.reserved - want;
}

let ok = 0;
let myErrors = 0;
let otherErrors = 0;
let rawThrows = 0;
let remaining = 0;
let lastSeen = "";

for (let i = 0; i < stocks.length; i++) {
  const want = 5 + ((i * 6) % 30);
  try {
    remaining += reserve(stocks[i], want);
    ok++;
  } catch (e) {
    if (e instanceof MyError) {
      myErrors++;
      lastSeen = e.name + "|" + e.message;
    } else if (e instanceof Error) {
      otherErrors++;
      lastSeen = e.name + "|" + e.message;
    } else {
      rawThrows++;
      lastSeen = String(e);
    }
  }
}

console.log("stocks", stocks.length, "ok", ok, "remaining", remaining);
console.log("myErrors", myErrors, "otherErrors", otherErrors, "rawThrows", rawThrows);
console.log("lastSeen", lastSeen);
console.log("isMyErrorName", lastSeen.indexOf("MyError|") === 0, "allHandled", ok + myErrors + otherErrors + rawThrows === stocks.length);

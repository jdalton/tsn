// Test implements: an in-memory repository implements a unified interface, used by the inventory service for multi-step reservations.
interface Store {
  put(key: string, value: number): void;
  get(key: string): number;
  remove(key: string): boolean;
  size(): number;
}

interface Entry { key: string; value: number }

class MemoryStore implements Store {
  private entries: Entry[];

  constructor() { this.entries = []; }

  put(key: string, value: number): void {
    for (const e of this.entries) {
      if (e.key === key) {
        e.value = value;
        return;
      }
    }
    this.entries.push({ key: key, value: value });
  }
  get(key: string): number {
    for (const e of this.entries) if (e.key === key) return e.value;
    return -1;
  }
  remove(key: string): boolean {
    for (let i = 0; i < this.entries.length; i++) {
      if (this.entries[i].key === key) {
        this.entries.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  size(): number { return this.entries.length; }
}

class StockService {
  store: Store;
  reserved: number;

  constructor(store: Store) {
    this.store = store;
    this.reserved = 0;
  }

  restock(sku: string, qty: number): void {
    const have = this.store.get(sku);
    this.store.put(sku, have < 0 ? qty : have + qty);
  }

  reserve(sku: string, qty: number): boolean {
    const have = this.store.get(sku);
    if (have < qty || qty <= 0) return false;
    this.store.put(sku, have - qty);
    this.reserved += qty;
    return true;
  }

  level(sku: string): number { return this.store.get(sku); }
}

const store = new MemoryStore();
const service = new StockService(store);
for (let i = 0; i < 6; i++) service.restock("sku-" + (i % 3), 20 + i * 7);
let ok = 0;
let rejected = 0;
for (let i = 0; i < 18; i++) {
  const sku = "sku-" + (i % 3);
  const qty = 3 + ((i * 5) % 17);
  if (service.reserve(sku, qty)) ok += 1;
  else rejected += 1;
}
for (let i = 0; i < 3; i++) console.log("sku-" + i, service.level("sku-" + i), store.size());
console.log("reserved", service.reserved, "ok", ok, "rejected", rejected);
console.log("remove", store.remove("sku-0"), store.remove("sku-0"), "size", store.size());

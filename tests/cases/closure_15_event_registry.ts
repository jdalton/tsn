// Test an event handler registry: on/once register callbacks, and emit runs them in registration order.
type Listener = (payload: number) => void;
interface Entry {
  fn: Listener;
  once: boolean;
  fired: boolean;
}
interface Bus {
  on: (name: string, fn: Listener) => void;
  once: (name: string, fn: Listener) => void;
  emit: (name: string, payload: number) => number;
  count: (name: string) => number;
}

function makeBus(): Bus {
  const table: Record<string, Entry[] | undefined> = {};
  return {
    on: (name: string, fn: Listener): void => {
      const list = table[name];
      if (list === undefined) {
        table[name] = [{ fn: fn, once: false, fired: false }];
      } else {
        list.push({ fn: fn, once: false, fired: false });
      }
    },
    once: (name: string, fn: Listener): void => {
      const list = table[name];
      if (list === undefined) {
        table[name] = [{ fn: fn, once: true, fired: false }];
      } else {
        list.push({ fn: fn, once: true, fired: false });
      }
    },
    emit: (name: string, payload: number): number => {
      const list = table[name];
      if (list === undefined) return 0;
      let calls = 0;
      for (const entry of list) {
        if (entry.once && entry.fired) continue;
        entry.fn(payload);
        entry.fired = entry.once;
        calls++;
      }
      return calls;
    },
    count: (name: string): number => {
      const list = table[name];
      if (list === undefined) return 0;
      let active = 0;
      for (const entry of list) {
        if (!(entry.once && entry.fired)) active++;
      }
      return active;
    },
  };
}

const bus = makeBus();
let orderTotal = 0;
let auditTotal = 0;
let onceTotal = 0;
let orderCalls = 0;
bus.on("order", (payload: number): void => {
  orderTotal += payload;
  orderCalls++;
});
bus.on("order", (payload: number): void => {
  auditTotal += payload * 2;
});
bus.once("order", (payload: number): void => {
  onceTotal += payload;
});
for (let i = 1; i <= 6; i++) {
  bus.emit("order", i * 5);
}
bus.emit("missing", 1);
console.log("order", orderTotal, "audit", auditTotal, "once", onceTotal);
console.log("calls", orderCalls, "active", bus.count("order"), "missing", bus.count("missing"));
console.log("balanced", auditTotal === orderTotal * 2 && onceTotal === 5);

// xstate: state machines run synchronously through actors: an order workflow with guards, assign actions, nested and
// parallel states, always-transitions, entry / exit actions and snapshots; pure transitions via getNextSnapshot too.
import { setup, createActor, assign, getNextSnapshot } from "xstate";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const orderMachine = setup({
  types: {} as { context: { items: number; total: number; retries: number; log: string[] }; events: { type: "ADD"; price: number } | { type: "REMOVE" } | { type: "CHECKOUT" } | { type: "PAY"; ok: boolean } | { type: "RETRY" } | { type: "CANCEL" } | { type: "SHIP" } | { type: "TICK" } },
  guards: { hasItems: ({ context }) => context.items > 0, canRetry: ({ context }) => context.retries < 2, paid: ({ event }) => event.type === "PAY" && event.ok, bigOrder: ({ context }) => context.total > 400 },
  actions: {
    add: assign({ items: ({ context }) => context.items + 1, total: ({ context, event }) => context.total + (event.type === "ADD" ? event.price : 0) }),
    remove: assign({ items: ({ context }) => Math.max(0, context.items - 1), total: ({ context }) => (context.items > 0 ? context.total * (context.items - 1) / context.items : 0) }),
    countRetry: assign({ retries: ({ context }) => context.retries + 1 }),
    note: assign({ log: ({ context }, params: { msg: string }) => (context.log.length > 20 ? [params.msg] : [...context.log, params.msg]) }),
  },
}).createMachine({
  id: "order", initial: "cart", context: { items: 0, total: 0, retries: 0, log: [] },
  states: {
    cart: { on: { ADD: { actions: "add" }, REMOVE: { actions: "remove" }, CHECKOUT: [{ guard: "hasItems", target: "checkout" }, { actions: { type: "note", params: { msg: "empty" } } }] } },
    checkout: { initial: "review", entry: { type: "note", params: { msg: "in" } }, exit: { type: "note", params: { msg: "out" } }, on: { CANCEL: "cart" },
      states: { review: { always: [{ guard: "bigOrder", target: "approval" }], on: { PAY: [{ guard: "paid", target: "#order.fulfil" }, { target: "failed" }] } }, approval: { on: { TICK: "paying" } }, paying: { on: { PAY: [{ guard: "paid", target: "#order.fulfil" }, { target: "failed" }] } },
        failed: { entry: "countRetry", on: { RETRY: [{ guard: "canRetry", target: "paying" }, { target: "#order.cancelled" }] } } } },
    fulfil: { type: "parallel", states: { pack: { initial: "todo", states: { todo: { on: { TICK: "done" } }, done: {} } }, invoice: { initial: "todo", states: { todo: { on: { TICK: "sent" } }, sent: {} } } }, on: { SHIP: "shipped" } },
    shipped: { type: "final" }, cancelled: { type: "final" },
  },
});
const evs: any[] = [() => ({ type: "ADD", price: rnd(20000) / 100 }), () => ({ type: "REMOVE" }), () => ({ type: "CHECKOUT" }), () => ({ type: "PAY", ok: rnd(3) != 0 }), () => ({ type: "RETRY" }), () => ({ type: "CANCEL" }), () => ({ type: "SHIP" }), () => ({ type: "TICK" }), () => ({ type: "ADD", price: 5 }), () => ({ type: "TICK" })];
let h = 57, shipped = 0, cancelled = 0, transitions = 0, sends = 0;
for (let run = 0; run < 4000; run++) {
  const actor = createActor(orderMachine);
  actor.subscribe(() => { transitions++; });
  actor.start();
  for (let i = 0; i < 60 && actor.getSnapshot().status === "active"; i++) { actor.send(evs[rnd(evs.length)]()); sends++; }
  const s = actor.getSnapshot();
  if (s.matches("shipped")) shipped++; else if (s.matches("cancelled")) cancelled++;
  if (run % 16 == 0) h = hash(h, JSON.stringify(s.value) + s.context.items + ":" + Math.round(s.context.total) + ":" + s.context.log.join("") + s.can({ type: "TICK" }) + s.hasTag("x"));
  actor.stop();
}
let snap = getNextSnapshot(orderMachine, orderMachine.resolveState({ value: "cart", context: { items: 0, total: 0, retries: 0, log: [] } }), { type: "ADD", price: 10 });
for (let i = 0; i < 3000; i++) snap = getNextSnapshot(orderMachine, snap, evs[i % evs.length]());
console.log("shipped", shipped, "cancelled", cancelled, "transitions", transitions, "sends", sends, "pure", JSON.stringify(snap.value), snap.context.items, "hash", h);

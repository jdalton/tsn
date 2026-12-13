// zod: validate generated records (some valid, some broken in different ways) against a nested schema with unions, arrays,
// optional / default fields, refinements, transforms and enums; collect the issues of the failures.
import { z } from "zod";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Address = z.object({ street: z.string().min(3), city: z.string(), zip: z.string().regex(/^\d{5}$/), geo: z.tuple([z.number().min(-90).max(90), z.number()]).optional() });
const Item = z.object({ sku: z.string().startsWith("sku-"), qty: z.number().int().positive(), price: z.number().nonnegative(), tags: z.array(z.string()).max(4).default([]) });
const Payment = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("card"), last4: z.string().length(4), exp: z.string() }),
  z.object({ kind: z.literal("bank"), iban: z.string().min(10) }),
  z.object({ kind: z.literal("cash") }),
]);
const Order = z.object({
  id: z.number().int(), email: z.string().email(), role: z.enum(["admin", "user", "guest"]), address: Address, items: z.array(Item).min(1), payment: Payment,
  note: z.string().nullable().optional(), created: z.string().transform((s) => s.length), meta: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
}).refine((o) => o.items.reduce((a, i) => a + i.qty, 0) < 60, { message: "too many items" });
function order(i: number): any {
  const bad = rnd(3) == 0 ? 1 + rnd(9) : 0;
  const items: any[] = []; const n = (bad == 1 ? 0 : 1) + rnd(5);
  for (let k = 0; k < n; k++) items.push({ sku: (bad == 2 ? "x-" : "sku-") + word(), qty: bad == 3 ? 1.5 : 1 + rnd(bad == 9 ? 40 : 9), price: rnd(10000) / 100, tags: rnd(2) == 0 ? [word(), word()] : undefined });
  const pk = rnd(3);
  return { id: i, email: bad == 4 ? word() : word() + "@" + word() + ".com", role: bad == 5 ? "root" : ["admin", "user", "guest"][rnd(3)],
    address: { street: word() + " street", city: word(), zip: bad == 6 ? "12a45" : String(10000 + rnd(89999)), geo: rnd(2) == 0 ? [rnd(180) - 90, rnd(360) - 180] : undefined },
    items, payment: pk == 0 ? { kind: "card", last4: bad == 7 ? "123" : "1234", exp: "12/30" } : pk == 1 ? { kind: bad == 8 ? "wire" : "bank", iban: "DE00123456789" + i } : { kind: "cash" },
    note: rnd(3) == 0 ? null : rnd(2) == 0 ? word() : undefined, created: "2026-01-" + (10 + rnd(18)), meta: { a: word(), b: rnd(100), c: rnd(2) == 0 } };
}
let h = 11, ok = 0, issues = 0, acc = 0;
for (let i = 0; i < 36000; i++) {
  const r = Order.safeParse(order(i));
  if (r.success) { ok++; acc += r.data.created + r.data.items.length + r.data.items[0].tags.length; }
  else { issues += r.error.issues.length; for (const is of r.error.issues) h = hash(h, is.code + ":" + is.path.join(".") + ":" + is.message); }
}
let thrown = 0;
for (let i = 0; i < 2000; i++) { try { acc += Item.parse({ sku: "sku-" + i, qty: i % 5, price: i }).qty; } catch (e: any) { thrown++; h = hash(h, e.issues[0].message); } }
console.log("ok", ok, "issues", issues, "thrown", thrown, "acc", acc, "hash", h);

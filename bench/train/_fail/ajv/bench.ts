// ajv: compile JSON schemas (nested objects, $ref / definitions, oneOf, patterns, enums, numeric and array constraints,
// additionalProperties) and validate generated documents, collecting the validation errors.
import { Ajv } from "ajv";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const schema = {
  $id: "https://example.com/order.json", type: "object", required: ["id", "customer", "lines", "status"], additionalProperties: false,
  definitions: {
    money: { type: "number", minimum: 0, multipleOf: 0.01 },
    line: { type: "object", required: ["sku", "qty"], properties: { sku: { type: "string", pattern: "^[A-Z]{3}-[0-9]{4}$" }, qty: { type: "integer", minimum: 1, maximum: 99 }, price: { $ref: "#/definitions/money" },
      options: { type: "array", items: { type: "string", minLength: 2 }, uniqueItems: true, maxItems: 3 } } },
  },
  properties: {
    id: { type: "integer" }, status: { enum: ["new", "paid", "shipped", "void"] },
    customer: { type: "object", required: ["name"], properties: { name: { type: "string", minLength: 1, maxLength: 12 }, age: { type: "integer", minimum: 18 }, vip: { type: "boolean" } }, additionalProperties: { type: "string" } },
    lines: { type: "array", minItems: 1, items: { $ref: "#/definitions/line" } },
    ship: { oneOf: [{ type: "object", required: ["pickup"], properties: { pickup: { const: true } } }, { type: "object", required: ["street", "zip"], properties: { street: { type: "string" }, zip: { type: "string", pattern: "^[0-9]{5}$" } } }] },
    total: { $ref: "#/definitions/money" }, coupon: { type: ["string", "null"] },
  },
  if: { properties: { status: { const: "shipped" } } }, then: { required: ["ship"] },
};
function sku(bad: boolean): string { const a = "ABCDEFGHIJ"; return a[rnd(10)] + a[rnd(10)] + (bad ? "x" : a[rnd(10)]) + "-" + (1000 + rnd(9000)); }
function doc(i: number): any {
  const bad = rnd(3) == 0 ? 1 + rnd(8) : 0;
  const lines: any[] = []; const n = (bad == 1 ? 0 : 1) + rnd(6);
  for (let k = 0; k < n; k++) lines.push({ sku: sku(bad == 2), qty: bad == 3 ? 100 + k : 1 + rnd(20), price: rnd(100000) / 100, options: rnd(2) == 0 ? (bad == 4 ? ["aa", "aa"] : ["aa", "bb" + k]) : undefined });
  const o: any = { id: i, status: bad == 5 ? "lost" : ["new", "paid", "shipped", "void"][rnd(4)], customer: { name: bad == 6 ? "" : word(), age: 18 + rnd(60), vip: rnd(2) == 0, nick: word() }, lines,
    total: rnd(1000000) / 100, coupon: rnd(2) == 0 ? null : word() };
  if (rnd(3) != 0 || bad == 7) o.ship = rnd(2) == 0 ? { pickup: true } : { street: word(), zip: bad == 7 ? "abc" : String(10000 + rnd(89999)) };
  if (bad == 8) o.extra = 1;
  return o;
}
const ajv = new Ajv({ allErrors: true });
const validate = ajv.compile(schema);
const quick = new Ajv().compile({ type: "array", items: { type: "object", properties: { x: { type: "number" }, y: { type: "number" }, label: { type: "string", maxLength: 8 } }, required: ["x", "y"] } });
let h = 12, ok = 0, errs = 0;
for (let i = 0; i < 120000; i++) {
  const d = doc(i);
  if (validate(d)) ok++;
  else for (const e of validate.errors!) { errs++; h = hash(h, e.instancePath + " " + e.keyword + " " + e.message); }
}
for (let i = 0; i < 4000; i++) {
  const pts: any[] = []; for (let k = 0; k < 20; k++) pts.push(k == 7 && i % 9 == 0 ? { x: "1", y: 2 } : { x: k, y: i, label: word() });
  if (quick(pts)) ok++; else { errs++; h = hash(h, ajv.errorsText(quick.errors)); }
}
console.log("ok", ok, "errs", errs, "hash", h);

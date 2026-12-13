// @cfworker/json-schema + tv4: validate generated documents against JSON Schemas (draft 2019-09 and draft-04) with
// $ref, combinators, formats, patterns and dependencies, collecting every error.
import { Validator } from "@cfworker/json-schema";
import tv4Ns from "tv4";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const tv4: any = (tv4Ns as any).validateMultiple ? tv4Ns : (tv4Ns as any).default;
const schema: any = { $id: "https://example.com/order", type: "object", required: ["id", "customer", "items"], properties: { id: { type: "integer", minimum: 1 }, customer: { $ref: "#/definitions/person" }, items: { type: "array", minItems: 1, maxItems: 8, uniqueItems: true, items: { $ref: "#/definitions/item" } }, note: { type: "string", maxLength: 40, pattern: "^[a-z ]*$" }, status: { enum: ["new", "paid", "shipped"] }, ship: { oneOf: [{ type: "object", required: ["street"], properties: { street: { type: "string" } }, additionalProperties: false }, { type: "object", required: ["box"], properties: { box: { type: "integer" } }, additionalProperties: false }] }, tags: { type: "array", items: { type: "string", minLength: 2 } }, meta: { type: "object", patternProperties: { "^x-": { type: ["string", "number"] } }, additionalProperties: false, minProperties: 1 } }, dependencies: { ship: ["status"] }, definitions: { person: { type: "object", required: ["name"], properties: { name: { type: "string", minLength: 3 }, age: { type: "integer", minimum: 0, maximum: 120 }, email: { type: "string", pattern: "^[^@ ]+@[^@ ]+$" }, friend: { $ref: "#/definitions/person" } } }, item: { type: "object", required: ["sku", "qty"], properties: { sku: { type: "string", pattern: "^[A-Z]{3}-[0-9]+$" }, qty: { type: "integer", minimum: 1, multipleOf: 1 }, price: { type: "number", exclusiveMinimum: 0 }, opts: { anyOf: [{ type: "null" }, { type: "array", items: { type: "string" } }], not: { type: "boolean" } } } } } };
const s04 = JSON.parse(JSON.stringify(schema)); s04.definitions.item.properties.price = { type: "number", minimum: 0, exclusiveMinimum: true }; delete s04.$id;
const v19 = new Validator(schema, "2019-09", false), v7 = new Validator(schema, "7", true);
const bad = () => rnd(7) == 0;
function person(d: number): any { const p: any = { name: bad() ? "x" : word() + word() }; if (rnd(2)) p.age = bad() ? 200 : rnd(100); if (rnd(2)) p.email = bad() ? "nope" : word() + "@" + word() + ".org"; if (d < 2 && rnd(3) == 0) p.friend = person(d + 1); return p; }
function order(i: number): any { const o: any = { id: bad() ? 0 : i + 1, customer: person(0), items: [] }; for (let k = 0; k < (bad() ? 0 : 1 + rnd(5)); k++) { const it: any = { sku: bad() ? "bad" : "ABC-" + rnd(1e5), qty: bad() ? 0 : 1 + rnd(9) }; if (rnd(2)) it.price = bad() ? 0 : rnd(10000) / 100; if (rnd(3) == 0) it.opts = bad() ? true : rnd(2) ? null : [word()]; o.items.push(it); } if (bad() && o.items.length) o.items.push(o.items[0]); if (rnd(2)) o.note = bad() ? "UPPER " + word() : word() + " " + word(); if (rnd(2)) o.status = bad() ? "lost" : ["new", "paid", "shipped"][rnd(3)]; if (rnd(3) == 0) o.ship = bad() ? { street: "a", box: 1 } : rnd(2) ? { street: word() } : { box: rnd(99) }; if (rnd(3) == 0) o.tags = [word(), bad() ? "x" : word()]; if (rnd(4) == 0) o.meta = bad() ? {} : { ["x-" + word()]: rnd(2) ? 1 : word() }; if (bad()) delete o.customer; return o; }
let h = 230, valid = 0, errs = 0;
for (let i = 0; i < 5000; i++) {
  const o = order(i), a = v19.validate(o), b = v7.validate(o), c = tv4.validateMultiple(o, s04);
  if (a.valid) valid++; errs += a.errors.length + c.errors.length;
  h = hash(h, a.valid + ":" + b.valid + ":" + c.valid + ":" + a.errors.length + ":" + a.errors.slice(0, 3).map((e: any) => e.keyword + e.instanceLocation).join(",") + ":" + (b.errors[0] ? b.errors[0].keywordLocation : "") + ":" + c.errors.slice(0, 3).map((e: any) => e.code + e.dataPath + e.schemaPath).join(","));
}
console.log("valid", valid, "errors", errs, "hash", h);

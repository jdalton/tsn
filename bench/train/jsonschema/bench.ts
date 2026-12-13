// yup + joi + jsonschema + @sinclair/typebox (Value): validate generated records (some valid, some broken) against the same
// nested schema in four schema libraries: casts / defaults, error paths and messages, conditional rules, references.
import * as yup from "yup";
import Joi from "joi";
import { Validator } from "jsonschema";
import { Type } from "@sinclair/typebox";
import { Value } from "@sinclair/typebox/value";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const ySchema = yup.object({ id: yup.number().integer().positive().required(), name: yup.string().trim().min(3).max(20).required(), email: yup.string().email().required(), age: yup.number().min(0).max(120).default(30), role: yup.string().oneOf(["admin", "user", "guest"]).default("user"),
  tags: yup.array().of(yup.string().min(2).required()).max(4).default([]), address: yup.object({ city: yup.string().required(), zip: yup.string().matches(/^\d{5}$/).required() }).required(), admin: yup.object({ level: yup.number().min(1).max(5) }).when("role", { is: "admin", then: s => s.required(), otherwise: s => s.strip() }) });
const jSchema = Joi.object({ id: Joi.number().integer().positive().required(), name: Joi.string().trim().min(3).max(20).required(), email: Joi.string().pattern(/^[^@\s]+@[^@\s]+\.[a-z]+$/).required(), age: Joi.number().min(0).max(120).default(30), role: Joi.string().valid("admin", "user", "guest").default("user"),
  tags: Joi.array().items(Joi.string().min(2)).max(4).default([]), address: Joi.object({ city: Joi.string().required(), zip: Joi.string().pattern(/^\d{5}$/).required() }).required(), admin: Joi.when("role", { is: "admin", then: Joi.object({ level: Joi.number().min(1).max(5) }).required(), otherwise: Joi.any().strip() }), password: Joi.string().min(4), confirm: Joi.ref("password") }).with("password", "confirm");
const js = { $id: "/user", type: "object", required: ["id", "name", "email", "address"], additionalProperties: false, properties: { id: { type: "integer", minimum: 1 }, name: { type: "string", minLength: 3, maxLength: 20 }, email: { type: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[a-z]+$" }, age: { type: "number", minimum: 0, maximum: 120 }, role: { enum: ["admin", "user", "guest"] },
  tags: { type: "array", maxItems: 4, uniqueItems: true, items: { type: "string", minLength: 2 } }, address: { $ref: "/address" }, admin: { type: "object", properties: { level: { type: "integer", minimum: 1, maximum: 5 } } }, password: { type: "string" }, confirm: { type: "string" } }, if: { properties: { role: { const: "admin" } }, required: ["role"] }, then: { required: ["admin"] } };
const validator = new Validator(); validator.addSchema({ $id: "/address", type: "object", required: ["city", "zip"], properties: { city: { type: "string" }, zip: { type: "string", pattern: "^\\d{5}$" } } }, "/address");
const T = Type.Object({ id: Type.Integer({ minimum: 1 }), name: Type.String({ minLength: 3, maxLength: 20 }), email: Type.String({ pattern: "^[^@\\s]+@[^@\\s]+\\.[a-z]+$" }), age: Type.Optional(Type.Number({ minimum: 0, maximum: 120, default: 30 })), role: Type.Optional(Type.Union([Type.Literal("admin"), Type.Literal("user"), Type.Literal("guest")], { default: "user" })),
  tags: Type.Optional(Type.Array(Type.String({ minLength: 2 }), { maxItems: 4 })), address: Type.Object({ city: Type.String(), zip: Type.String({ pattern: "^\\d{5}$" }) }), admin: Type.Optional(Type.Object({ level: Type.Integer({ minimum: 1, maximum: 5 }) })), password: Type.Optional(Type.String()), confirm: Type.Optional(Type.String()) });
const T2 = Type.Object({ a: Type.Number({ default: 3 }), b: Type.Array(Type.String()), c: Type.Optional(Type.Boolean()), d: Type.Object({ e: Type.Literal("x") }) });
function rec(i: number): any { const r: any = { id: rnd(12) == 0 ? -i : i + 1, name: rnd(10) == 0 ? "ab" : "  " + word() + rnd(99) + " ", email: rnd(8) == 0 ? word() : word() + "@" + word() + ".com", address: { city: word(), zip: rnd(9) == 0 ? "12a45" : String(10000 + rnd(89999)) } };
  if (rnd(2)) r.age = rnd(10) == 0 ? 150 : rnd(90); if (rnd(2)) r.role = ["admin", "user", "guest", "root"][rnd(4)]; if (rnd(2)) r.tags = [word(), word(), rnd(7) == 0 ? "x" : word()].slice(rnd(3)); if (r.role == "admin" && rnd(4)) r.admin = { level: 1 + rnd(6) }; if (rnd(6) == 0) { r.password = word(); r.confirm = rnd(3) ? r.password : "nope"; } return r; }
let h = 139, ok = [0, 0, 0, 0], issues = 0;
for (let i = 0; i < 2500; i++) {
  const r = rec(i);
  try { const v: any = ySchema.validateSync(r, { abortEarly: false, stripUnknown: true }); ok[0]++; if (i % 5 == 0) h = hash(h, JSON.stringify(v)); } catch (e: any) { issues += e.errors.length; h = hash(h, e.inner.map((x: any) => x.path + ":" + x.type).sort().join(",")); }
  const j = jSchema.validate(r, { abortEarly: false }); if (j.error) { issues += j.error.details.length; h = hash(h, j.error.details.map((d: any) => d.path.join(".") + ":" + d.type).join(",")); } else { ok[1]++; if (i % 5 == 0) h = hash(h, JSON.stringify(j.value)); }
  const s = validator.validate(r, js as any, { nestedErrors: true }); if (s.valid) ok[2]++; else { issues += s.errors.length; h = hash(h, s.errors.map(e => e.property + ":" + e.name).join(",")); }
  if (Value.Check(T, r)) { ok[3]++; if (i % 5 == 0) h = hash(h, JSON.stringify(Value.Default(T, Value.Clone(r)))); } else { const es = [...Value.Errors(T, r)]; issues += es.length; h = hash(h, es.map(e => e.path + ":" + e.type).join(",")); }
  if (i % 100 == 0) h = hash(h, JSON.stringify(Value.Create(T2)) + JSON.stringify(Value.Clean(T2, { ...Value.Create(T2), extra: 1 })) + Value.Equal(r, Value.Clone(r)) + JSON.stringify(ySchema.describe().fields.age) + JSON.stringify(Value.Diff({ a: 1, b: [1, 2] }, { a: 2, b: [1] })) + yup.reach(ySchema, "address.zip").isValidSync("12345") + String(ySchema.cast({ id: "7", name: " x ", email: "", address: {} }, { assert: false }).id));
}
console.log("ok", ok.join(","), "issues", issues, "hash", h);

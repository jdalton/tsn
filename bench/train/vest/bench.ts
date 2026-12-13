// vest: a sign-up form suite (tests, warnings, groups, skipWhen, each, enforce rules) run (then reset) over generated
// form data; errors, warnings and validity per field.
import { create, test, enforce, warn, group, skipWhen, each, only } from "vest";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const suite = create((data: any, field?: string) => {
  only(field);
  test("username", "required", () => { enforce(data.username).isNotBlank(); });
  test("username", "too short", () => { enforce(data.username).longerThanOrEquals(4); });
  test("username", "letters only", () => { enforce(data.username).matches(/^[a-z]+$/); });
  test("age", "adult", () => { enforce(data.age).isNumber().greaterThanOrEquals(18); });
  test("age", "suspicious", () => { warn(); enforce(data.age).lessThan(100); });
  skipWhen(!data.password, () => { test("confirm", "mismatch", () => { enforce(data.confirm).equals(data.password); }); });
  test("password", "weak", () => { warn(); enforce(data.password).longerThan(7); });
  group("address", () => { test("zip", "5 digits", () => { enforce(data.zip).matches(/^\d{5}$/); }); test("city", "required", () => { enforce(data.city).isString().isNotEmpty(); }); });
  each(data.emails, (e: string, i: number) => { test("email", "bad email " + i, () => { enforce(e).matches(/^[a-z]+@[a-z]+\.[a-z]{2,}$/); }); });
  test("tags", "between 1 and 3", () => { enforce(data.tags).isArray().lengthNotEquals(0).shorterThanOrEquals(3); });
});
function form(): any { const pw = rnd(3) == 0 ? "" : word() + (rnd(2) ? word() : ""); return { username: rnd(8) == 0 ? "" : rnd(5) == 0 ? word() + rnd(9) : word(), age: rnd(10) == 0 ? String(rnd(50)) : rnd(120), password: pw, confirm: rnd(4) == 0 ? word() : pw, zip: String(rnd(200000)), city: rnd(6) == 0 ? "" : word(), emails: Array.from({ length: rnd(3) }, () => (rnd(4) == 0 ? word() : word() + "@" + word() + ".io")), tags: Array.from({ length: rnd(5) }, word) }; }
let valid = 0, h = 53;
for (let i = 0; i < 6000; i++) {
  const d = form(); const r = (suite as any).run(d);
  if (r.isValid()) valid++;
  const e = r.getErrors(), w = r.getWarnings();
  const s = JSON.stringify(e) + "|" + JSON.stringify(w) + "|" + r.hasErrorsByGroup("address") + r.isValid("username");
  h = hash(h, s);
  if (i % 600 == 0) console.log(s.slice(0, 160));
  (suite as any).reset();
}
console.log("valid", valid, "hash", h);

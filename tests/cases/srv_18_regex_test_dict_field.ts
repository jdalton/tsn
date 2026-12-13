// the field's value is a dynamic value; the argument is converted like JS ToString.
const SERVICE_TIER = /^[a-z][a-z0-9_-]{0,31}$/;
function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
type Mode = { kind: "default" } | { kind: "fast"; serviceTier?: string };
function parseMode(value: unknown): Mode {
  if (!isPlainRecord(value)) return { kind: "default" };
  if (value.kind === "fast") {
    return typeof value.serviceTier === "string" && SERVICE_TIER.test(value.serviceTier) ? { kind: "fast", serviceTier: value.serviceTier } : { kind: "fast" };
  }
  return { kind: "default" };
}
for (const v of JSON.parse(`[null, {"kind": "fast", "serviceTier": "priority"}, {"kind": "fast", "serviceTier": "Bad Tier"}, {"kind": "fast", "serviceTier": 7}, {"kind": "x"}]`) as unknown[]) {
  console.log(JSON.stringify(parseMode(v)));
}
const rec: Record<string, unknown> = JSON.parse('{"id":"3f2c1a9e-8b7d-4c6e-9a1b-2d3e4f5a6b7c","n":12}');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
console.log(typeof rec.id !== "string" || !UUID.test(rec.id) ? "bad" : "uuid", /^\d+$/.exec(String(rec.n))?.[0]);

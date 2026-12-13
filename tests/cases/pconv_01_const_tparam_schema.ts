// pi telemetry.ts: defineTelemetrySchema<const T extends Schema>(...) result handed to readonly [Schema, ...Schema[]] (Rec<literal> → Rec<SpanDef>).
type AttrDef = { type: "string" | "number"; description: string; required?: boolean; values?: readonly string[] };
type MetricDef = {
  description: string;
  unit?: string;
  attributes: Record<string, AttrDef>;
} & ({ kind: "counter" | "upDownCounter"; boundaries?: never } | { kind: "histogram"; boundaries?: readonly number[] });
interface SpanDef { description: string; startAttributes?: Record<string, AttrDef> }
interface SchemaDef {
  version: number;
  spans: Record<string, SpanDef>;
  metrics?: Record<string, MetricDef>;
}
function defineSchema<const T extends SchemaDef>(schema: T): T {
  return schema;
}
type Schemas = readonly [SchemaDef, ...SchemaDef[]];
function collect<const S extends Schemas>(schemas: S): Map<string, MetricDef> {
  const defs = new Map<string, MetricDef>();
  for (const schema of schemas) {
    for (const [name, d] of Object.entries(schema.metrics ?? {})) defs.set(name, d);
  }
  return defs;
}
const provider = { type: "string", description: "Provider.", required: true } as const;
const S = defineSchema({
  version: 1,
  spans: { "a.req": { description: "req", startAttributes: { provider } } },
  metrics: {
    "a.dur": { kind: "histogram", description: "dur", unit: "ms", attributes: { provider } },
    "a.tok": { kind: "counter", description: "tok", attributes: { provider, kind: { type: "string", description: "k", values: ["in", "out"], required: true } } },
  },
});
const m = collect([S]);
for (const [k, v] of m) console.log(k, v.kind, v.description, v.unit, Object.keys(v.attributes).join(","));
console.log(S.spans["a.req"].description, S.version);

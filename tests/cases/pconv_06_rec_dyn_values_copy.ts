// pi telemetry.ts shape: the spans dictionary's values have different literal shapes (stored as a dictionary of dynamic values), handed to
// Record<string, SpanDef> inside a schema list; another Record<string, unknown> is written elsewhere (so only the runtime guard applies).
type AttrDef = { type: "string" | "number"; description: string; required?: boolean };
interface SpanDef { description: string; parents?: { kind: string }; startAttributes?: Record<string, AttrDef> }
interface SchemaDef { version: number; spans: Record<string, SpanDef> }
function defineSchema<const T extends SchemaDef>(schema: T): T { return schema; }
function spanNames<const S extends readonly [SchemaDef, ...SchemaDef[]]>(schemas: S): string[] {
  const out: string[] = [];
  for (const s of schemas) {
    for (const [name, d] of Object.entries(s.spans)) out.push(`${name}:${d.description}:${d.parents?.kind ?? "-"}:${Object.keys(d.startAttributes ?? {}).join("+")}`);
  }
  return out;
}
const provider = { type: "string", description: "Provider.", required: true } as const;
const request = { description: "req", parents: { kind: "any" }, startAttributes: { provider, api: { type: "string", description: "api" } } } as const;
const S = defineSchema({
  version: 1,
  spans: {
    "x.request": request,
    "x.poll": { ...request, description: "poll" },
    "x.bare": { description: "bare" },
  },
});
const bag: Record<string, unknown> = {};
bag["k"] = 1;
console.log(spanNames([S]).join("\n"));
console.log(spanNames([S, S]).length, Object.keys(bag).join(","), S.spans["x.poll"].description);

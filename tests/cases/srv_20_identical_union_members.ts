// configs both have `{ kind: "default" }`); a literal of that shape fits both, and JS cannot tell them apart either.
type ClaudeCfg = { kind: "default" } | { kind: "custom"; apiUrl: string; authType?: "auth_token" };
type PiCfg = { kind: "default" } | { kind: "pi-builtin"; providerId: string };
type BuiltinCfg = { kind: "connection"; connectionId: string } | { kind: "preset"; providerId: string; apiKey: string };
type Any = BuiltinCfg | ClaudeCfg | PiCfg;

function parse(runtime: string, value: unknown): Any | undefined {
  const rec = value !== null && typeof value === "object" ? (value as Record<string, unknown>) : undefined;
  if (runtime === "builtin") {
    if (rec && typeof rec.connectionId === "string") return { kind: "connection", connectionId: rec.connectionId };
    return undefined;
  }
  if (runtime === "claude") {
    if (!rec) return { kind: "default" };
    if (rec.kind === "custom" && typeof rec.apiUrl === "string") {
      return { kind: "custom", apiUrl: rec.apiUrl, ...(rec.authType === "auth_token" ? { authType: "auth_token" as const } : {}) };
    }
    return { kind: "default" };
  }
  if (runtime === "pi") {
    if (!rec) return { kind: "default" };
    if (rec.kind === "pi-builtin" && typeof rec.providerId === "string") return { kind: "pi-builtin", providerId: rec.providerId };
    return { kind: "default" };
  }
  return undefined;
}

function describe(p: Any | undefined): string {
  if (!p) return "none";
  switch (p.kind) {
    case "default": return "default " + ("apiUrl" in p) + " " + ("providerId" in p);
    case "custom": return "custom " + p.apiUrl + " " + (p.authType ?? "-");
    case "pi-builtin": return "pi " + p.providerId;
    case "connection": return "conn " + p.connectionId;
    case "preset": return "preset " + p.providerId;
  }
}

function claudeOnly(p: ClaudeCfg): string {
  return p.kind === "default" ? "claude-default" : "claude-custom " + p.apiUrl;
}
function piOnly(p: PiCfg): string {
  return p.kind === "default" ? "pi-default " + JSON.stringify(p) : "pi-builtin " + p.providerId;
}

const inputs: [string, unknown][] = [
  ["claude", null], ["claude", { kind: "custom", apiUrl: "u", authType: "auth_token" }], ["claude", { kind: "x" }],
  ["pi", 5], ["pi", { kind: "pi-builtin", providerId: "openai" }], ["pi", {}],
  ["builtin", { connectionId: "c1" }], ["builtin", 1], ["other", {}],
];
const out: Any[] = [];
for (const [r, v] of inputs) {
  const p = parse(r, v);
  console.log(r, describe(p), JSON.stringify(p));
  if (p) out.push(p);
}
const d1: ClaudeCfg = { kind: "default" };
const d2: PiCfg = { kind: "default" };
out.push(d1, d2);
console.log(claudeOnly(d1), piOnly(d2));
for (const p of out) {
  if (p.kind === "default") console.log(claudeOnly(p), piOnly(p), JSON.stringify({ ...p, extra: 1 }));
}
console.log(out.filter((p) => p.kind === "default").length, JSON.stringify(out));

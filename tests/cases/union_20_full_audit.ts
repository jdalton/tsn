// Tests combined unions: status literals, kind discrimination, typeof/in narrowing, undefined/null, ?., ??, !, never.
type Status = "ok" | "warn" | "err";

interface TextPayload { kind: "text"; body: string }
interface MetricPayload { kind: "metric"; value: number; unit?: string }
interface FlagPayload { kind: "flag"; enabled: boolean }
type Payload = TextPayload | MetricPayload | FlagPayload;

interface Meta { source?: { name?: string } }
interface Envelope { id: number; status: Status; payload: Payload; note: string | null; meta?: Meta }

function statusScore(status: Status): number {
  switch (status) {
    case "ok": return 2;
    case "warn": return 1;
    case "err": return -1;
    default: { const _x: never = status; return _x; }
  }
}

function measure(payload: Payload): number {
  if ("value" in payload) {
    return payload.value;
  }
  switch (payload.kind) {
    case "text": return payload.body.length;
    case "flag": return payload.enabled ? 1 : 0;
    default: { const _x: never = payload; return _x; }
  }
}

const envelopes: Envelope[] = [
  { id: 1, status: "ok", payload: { kind: "text", body: "ready" }, note: null, meta: { source: { name: "gateway" } } },
  { id: 2, status: "ok", payload: { kind: "metric", value: 12, unit: "ms" }, note: "sampled" },
  { id: 3, status: "warn", payload: { kind: "flag", enabled: true }, note: null, meta: {} },
  { id: 4, status: "err", payload: { kind: "text", body: "timeout" }, note: "retry", meta: { source: {} } },
  { id: 5, status: "ok", payload: { kind: "metric", value: 7 }, note: null, meta: { source: { name: "edge" } } },
  { id: 6, status: "warn", payload: { kind: "text", body: "slow" }, note: null },
];

function findEnvelope(id: number): Envelope | undefined {
  for (const env of envelopes) if (env.id === id) return env;
  return undefined;
}

let ok = 0, warn = 0, err = 0, score = 0;
let texts = 0, metrics = 0, flags = 0, measured = 0;
let nullNotes = 0, noteChars = 0, named = 0, direct = 0;
let metricUnits = 0, above = 0;
const limit = 10;
for (const env of envelopes) {
  if (env.status === "ok") ok++;
  else if (env.status === "warn") warn++;
  else err++;
  score += statusScore(env.status);
  measured += measure(env.payload);
  switch (env.payload.kind) {
    case "text": texts++; break;
    case "metric":
      metrics++;
      if (env.payload.unit !== undefined) metricUnits++;
      if (env.payload.value > limit) above++;
      break;
    case "flag": flags++; break;
  }
  if (env.note === null) nullNotes++;
  else noteChars += env.note.length;
  const rawSource: string | number = env.meta?.source?.name ?? 0;
  const source = typeof rawSource === "number" ? "direct" : rawSource;
  if (source === "direct") direct++;
  else named++;
}
const missing = findEnvelope(99) === undefined ? 1 : 0;
const first = envelopes[0]!;
const last = envelopes[envelopes.length - 1]!;
console.log("envs", envelopes.length, "ok", ok, "warn", warn, "err", err, "score", score);
console.log("text", texts, "metric", metrics, "flag", flags, "measured", measured);
console.log("nullNotes", nullNotes, "noteChars", noteChars, "named", named, "direct", direct);
console.log("first", first.id, "last", last.id, "missing", missing, "above", above, "units", metricUnits);

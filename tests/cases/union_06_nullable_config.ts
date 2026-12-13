// Tests T | null: config items use null to mean unset, falling back by priority.
type Level = "debug" | "info" | "warn" | "error";

interface RawConfig {
  level: Level | null;
  retries: number | null;
  timeoutMs: number | null;
  label: string | null;
}

function pickNumber(primary: number | null, secondary: number | null, fallback: number): number {
  if (primary !== null) return primary;
  if (secondary !== null) return secondary;
  return fallback;
}

function pickLabel(primary: string | null, fallback: string): string {
  if (primary !== null && primary.length > 0) return primary;
  return fallback;
}

const configs: RawConfig[] = [
  { level: "debug", retries: 5, timeoutMs: null, label: "worker" },
  { level: null, retries: null, timeoutMs: 1200, label: null },
  { level: "error", retries: null, timeoutMs: 800, label: "" },
  { level: "info", retries: 0, timeoutMs: null, label: "api" },
];

let nullFields = 0;
let retryTotal = 0;
let timeoutTotal = 0;
let debugCount = 0;
let summary = "";
for (let i = 0; i < configs.length; i++) {
  const cfg = configs[i];
  if (cfg.level === null) nullFields++;
  if (cfg.retries === null) nullFields++;
  if (cfg.timeoutMs === null) nullFields++;
  if (cfg.label === null) nullFields++;
  const level: Level = cfg.level ?? "info";
  const retries = pickNumber(cfg.retries, null, 3);
  const timeout = pickNumber(null, cfg.timeoutMs, 500);
  const label = pickLabel(cfg.label, "svc-" + (i + 1));
  if (level === "debug") debugCount++;
  retryTotal += retries;
  timeoutTotal += timeout;
  const piece = level + "/" + retries + "/" + timeout + "/" + label;
  summary = summary.length === 0 ? piece : summary + " " + piece;
}
console.log("configs", configs.length, "nullFields", nullFields, "debug", debugCount);
console.log("retryTotal", retryTotal, "timeoutTotal", timeoutTotal);
console.log(summary);
console.log("all-timeouts-positive", configs.every((c) => pickNumber(null, c.timeoutMs, 500) > 0));

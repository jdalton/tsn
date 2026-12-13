// Testing a common pattern: parse config text, fill in missing entries with defaults, check it, turn it into a typed config object, modify it, and write it back to text.
interface Limits { maxUsers: number; maxSize: number }
interface Config { host: string; port: number; secure: boolean; paths: string[]; limits: Limits; env: Record<string, string> }

const defaults: Config = { host: "localhost", port: 80, secure: false, paths: ["/"], limits: { maxUsers: 10, maxSize: 1024 }, env: {} };

function strOr(v: unknown, d: string): string {
  return typeof v === "string" ? v : d;
}
function numOr(v: unknown, d: number): number {
  return typeof v === "number" && !Number.isNaN(v) ? v : d;
}
function boolOr(v: unknown, d: boolean): boolean {
  return typeof v === "boolean" ? v : d;
}

function load(text: string): Config {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (e) {
    console.log("  invalid json:", (e as Error).message);
    return defaults;
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    console.log("  not an object");
    return defaults;
  }
  const o = raw as Record<string, unknown>;
  const paths: string[] = [];
  const rawPaths = o["paths"];
  if (Array.isArray(rawPaths)) {
    for (const p of rawPaths) if (typeof p === "string") paths.push(p);
  }
  let limits: Limits = defaults.limits;
  const rawLimits = o["limits"];
  if (typeof rawLimits === "object" && rawLimits !== null) {
    const l = rawLimits as Record<string, unknown>;
    limits = { maxUsers: numOr(l["maxUsers"], defaults.limits.maxUsers), maxSize: numOr(l["maxSize"], defaults.limits.maxSize) };
  }
  const env: Record<string, string> = {};
  const rawEnv = o["env"];
  if (typeof rawEnv === "object" && rawEnv !== null && !Array.isArray(rawEnv)) {
    const e = rawEnv as Record<string, unknown>;
    for (const k of Object.keys(e)) env[k] = String(e[k]);
  }
  return {
    host: strOr(o["host"], defaults.host),
    port: numOr(o["port"], defaults.port),
    secure: boolOr(o["secure"], defaults.secure),
    paths: paths.length > 0 ? paths : defaults.paths,
    limits: limits,
    env: env,
  };
}

const inputs: string[] = [
  '{"host":"example.org","port":8443,"secure":true,"paths":["/a","/b"],"limits":{"maxUsers":500},"env":{"MODE":"prod","DEBUG":false,"N":3}}',
  '{"port":"not a number","paths":[1,"/ok",null],"limits":null,"extra":"ignored"}',
  "{}",
  "[1,2,3]",
  '{"host": "broken"',
  "null",
];
for (const text of inputs) {
  console.log("input:", text);
  const cfg = load(text);
  console.log(" ", JSON.stringify(cfg));
}

const cfg = load(inputs[0]);
cfg.port += 1;
cfg.paths.push("/c");
cfg.env["ADDED"] = "yes";
cfg.limits = { maxUsers: cfg.limits.maxUsers * 2, maxSize: cfg.limits.maxSize };
const saved = JSON.stringify(cfg, null, 2);
console.log(saved);
const reloaded = load(saved);
console.log(JSON.stringify(reloaded) === JSON.stringify(cfg), reloaded.port, reloaded.paths.length, reloaded.env["ADDED"], reloaded.limits.maxUsers);

const direct = JSON.parse(saved) as Config;
console.log(direct.host, direct.port, direct.secure, direct.paths.join(","), direct.limits.maxSize, Object.keys(direct.env).join(","));

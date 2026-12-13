// Tests nullish coalescing ??: replace only null/undefined with defaults, keeping 0 and empty strings.
interface PartialConfig {
  host?: string;
  port?: number;
  ratio?: number;
  retries?: number;
  mode?: string;
}

function resolve(raw: PartialConfig): string {
  const host = raw.host ?? "localhost";
  const port = raw.port ?? 8080;
  const ratio = raw.ratio ?? 0.5;
  const retries = raw.retries ?? 2;
  const mode = raw.mode ?? "safe";
  return host + ":" + port + "/" + mode + "/r" + retries + "/x" + ratio;
}

const configs: PartialConfig[] = [
  { host: "api.local", port: 9000, ratio: 0.8, retries: 1, mode: "fast" },
  { host: "", port: 0, ratio: 0, retries: 0, mode: "" },
  { host: "cache.local" },
  {},
  { port: 3000, mode: "batch" },
  { ratio: 1, retries: 7 },
];

let hostDefaults = 0;
let portDefaults = 0;
let zeroPorts = 0;
let emptyHosts = 0;
let lines = "";
for (const cfg of configs) {
  if (cfg.host === undefined) hostDefaults++;
  if (cfg.port === undefined) portDefaults++;
  if (cfg.port === 0) zeroPorts++;
  if (cfg.host === "") emptyHosts++;
  const piece = resolve(cfg);
  lines = lines.length === 0 ? piece : lines + " ; " + piece;
}
const defaultTotal = hostDefaults + portDefaults;
console.log("configs", configs.length, "hostDefaults", hostDefaults, "portDefaults", portDefaults);
console.log("zeroPorts", zeroPorts, "emptyHosts", emptyHosts, "defaultTotal", defaultTotal);
console.log(lines);

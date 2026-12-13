// Tests config overriding: a base config is merged layer by layer from the environment layer and the command-line layer, with null meaning keep the lower layer.
type Level = "debug" | "info" | "warn" | "error";

interface Config {
  level: Level;
  retries: number;
  timeoutMs: number;
  verbose: boolean;
}

interface Overrides {
  level?: Level | null;
  retries?: number | null;
  timeoutMs?: number | null;
  verbose?: boolean | null;
}

function merge(base: Config, over: Overrides): Config {
  return {
    level: over.level ?? base.level,
    retries: over.retries ?? base.retries,
    timeoutMs: over.timeoutMs ?? base.timeoutMs,
    verbose: over.verbose ?? base.verbose,
  };
}

const base: Config = { level: "info", retries: 2, timeoutMs: 1000, verbose: false };
const envLayer: Overrides = { level: "warn", retries: 4, timeoutMs: null };
const cliLayer: Overrides = { level: null, retries: 0, verbose: true, timeoutMs: 2500 };

const afterEnv = merge(base, envLayer);
const afterCli = merge(afterEnv, cliLayer);

let nulls = 0;
if (envLayer.level === null) nulls++;
if (envLayer.retries === null) nulls++;
if (envLayer.timeoutMs === null) nulls++;
if (envLayer.verbose === null) nulls++;
if (cliLayer.level === null) nulls++;
if (cliLayer.retries === null) nulls++;
if (cliLayer.timeoutMs === null) nulls++;
if (cliLayer.verbose === null) nulls++;

function show(cfg: Config): string {
  return cfg.level + "/" + cfg.retries + "/" + cfg.timeoutMs + "/" + (cfg.verbose ? "v" : "q");
}

console.log("base", show(base));
console.log("env", show(afterEnv));
console.log("cli", show(afterCli));
console.log("nulls", nulls, "verbose", afterCli.verbose, "fast", afterCli.timeoutMs < 3000);
console.log("lower-retries", afterCli.retries < afterEnv.retries);

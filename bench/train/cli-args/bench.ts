// commander + minimist: parse generated command lines: a program with subcommands, typed / variadic / negatable options,
// defaults, custom parsers and errors (exitOverride, output captured); the same lines through minimist with aliases and types.
import { Command, Option, InvalidArgumentError } from "commander";
import minimist from "minimist";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let out = 0, ran = "";
function build(): Command {
  const p = new Command("tool"); p.exitOverride().configureOutput({ writeOut: (s: string) => { out += s.length; }, writeErr: (s: string) => { out += s.length; } });
  p.version("1.2.3").option("-v, --verbose", "more output", (_: string, prev: number) => prev + 1, 0).option("-c, --config <file>", "config file", "tool.json").option("--no-color", "plain output").addOption(new Option("-l, --level <level>", "log level").choices(["debug", "info", "warn"]).default("info"));
  p.command("build <target> [extra...]").alias("b").option("-o, --out <dir>", "output", "dist").option("-j, --jobs <n>", "jobs", (v: string) => { const n = parseInt(v, 10); if (Number.isNaN(n)) throw new InvalidArgumentError("not a number"); return n; }, 1).option("-D, --define <kv...>", "defines").option("--minify", "minify").action((target: string, extra: string[], o: any) => { ran = "build:" + target + ":" + extra.join(",") + ":" + JSON.stringify(o); });
  p.command("serve").option("-p, --port <n>", "port", "8080").option("--host [host]", "host").requiredOption("-r, --root <dir>", "root").action((o: any) => { ran = "serve:" + JSON.stringify(o); });
  const db = p.command("db"); db.command("migrate [steps]").option("--dry-run").action((steps: string | undefined, o: any) => { ran = "migrate:" + steps + ":" + JSON.stringify(o); }); db.command("seed <file>").action((f: string) => { ran = "seed:" + f; });
  return p;
}
function line(): string[] {
  const a: string[] = []; if (rnd(3) == 0) a.push("-" + "v".repeat(1 + rnd(3))); if (rnd(4) == 0) a.push("--config", word() + ".json"); if (rnd(4) == 0) a.push("--no-color"); if (rnd(4) == 0) a.push("-l", ["debug", "info", "warn", "loud"][rnd(4)]);
  switch (rnd(7)) {
    case 0: a.push("build", word()); if (rnd(2)) a.push(word(), word()); if (rnd(2)) a.push("-o", word()); if (rnd(2)) a.push("--jobs=" + (rnd(5) ? rnd(16) : "x")); if (rnd(2)) a.push("-D", "a=" + rnd(9), "b=" + word()); if (rnd(2)) a.push("--minify"); break;
    case 1: a.push("b", word(), "-j", String(rnd(9)), "--", "-not-an-option", word()); break;
    case 2: a.push("serve", "-r", word()); if (rnd(2)) a.push("-p" + (3000 + rnd(99))); if (rnd(2)) a.push("--host"); if (rnd(3) == 0) a.push("--host", word() + ".local"); break;
    case 3: a.push("serve", "--port", "1"); break;
    case 4: a.push("db", "migrate"); if (rnd(2)) a.push(String(rnd(5))); if (rnd(2)) a.push("--dry-run"); break;
    case 5: a.push("db", "seed", word() + ".sql"); break;
    default: a.push([ "--help", "--version", "bogus", "--unknown", "db", "build"][rnd(6)]);
  }
  return a;
}
let h = 104, errs = 0, keys = 0;
for (let i = 0; i < 5000; i++) {
  const argv = line(); ran = "";
  const p = build();
  try { p.parse(argv, { from: "user" }); h = hash(h, ran + JSON.stringify(p.opts())); } catch (e: any) { errs++; h = hash(h, e.code + ":" + e.exitCode); }
  const m = minimist(argv, { alias: { v: "verbose", c: "config", o: "out", j: "jobs", p: "port", r: "root", D: "define" }, boolean: ["verbose", "minify", "color", "dry-run"], string: ["config", "out", "root"], default: { color: true, jobs: 1 }, "--": i % 2 == 0, unknown: i % 5 == 0 ? (a: string) => !a.startsWith("--unk") : undefined } as any);
  keys += Object.keys(m).length; h = hash(h, JSON.stringify(m));
}
console.log("errors", errs, "out", out, "keys", keys, "hash", h, build().helpInformation().length);

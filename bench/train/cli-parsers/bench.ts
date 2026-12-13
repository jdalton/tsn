// mri + arg + cac + sade + dotenv: parse generated command lines with four more argument parsers (aliases, defaults, typed
// flags, sub-commands with actions) and generated .env texts (quotes, multi-line values, comments, export prefixes).
import mriNs from "mri";
import argNs from "arg";
import { cac } from "cac";
import sadeNs from "sade";
import dotenvNs from "dotenv";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const mri: any = (mriNs as any).default ?? mriNs, arg: any = (argNs as any).default ?? argNs, sade: any = (sadeNs as any).default ?? sadeNs, dotenv: any = (dotenvNs as any).default ?? dotenvNs;
function argv(): string[] { const a: string[] = [["build", "serve", "test"][rnd(3)]]; const n = 2 + rnd(8); for (let i = 0; i < n; i++) { switch (rnd(9)) { case 0: a.push("--port", String(1000 + rnd(9000))); break; case 1: a.push("-v"); break; case 2: a.push("--name=" + word()); break; case 3: a.push("--no-color"); break; case 4: a.push("-o", word() + ".js"); break; case 5: a.push("--tag", word(), "--tag", word()); break; case 6: a.push("-dq"); break; case 7: a.push(word() + ".ts"); break; default: a.push("--level", String(rnd(5))); } } if (rnd(4) == 0) a.push("--", "--raw", word()); return a; }
let h = 173, acc = 0, ran = 0;
const cli = cac("tool"); cli.option("--port <port>", "port", { default: 80 }).option("-v, --verbose", "verbose").option("--name <name>", "name").option("--no-color", "no color").option("-o, --out <file>", "out").option("--tag <tag>", "tags", { type: [] as any }).option("-d, --debug", "debug").option("-q, --quiet", "quiet").option("--level <n>", "level");
for (const c of ["build", "serve", "test"]) cli.command(c + " [...files]", c).option("--watch", "watch").action((files: string[], o: any) => { ran++; acc += files.length + (Number(o.port) | 0) % 7 + (o.verbose ? 1 : 0); });
for (let i = 0; i < 12000; i++) {
  const a = argv();
  const m = mri(a, { alias: { v: "verbose", o: "out", d: "debug", q: "quiet" }, boolean: ["verbose", "color", "debug", "quiet"], string: ["name", "out", "tag"], default: { port: 80, color: true } });
  const g = arg({ "--port": Number, "--verbose": Boolean, "-v": "--verbose", "--name": String, "--no-color": Boolean, "--out": String, "-o": "--out", "--tag": [String], "--debug": Boolean, "-d": "--debug", "--quiet": Boolean, "-q": "--quiet", "--level": Number }, { argv: a, permissive: i % 2 == 0, stopAtPositional: false });
  const c = cli.parse(["node", "tool", ...a], { run: true });
  if (i % 4 == 0) { const prog = sade("tool").option("-V, --verbose", "verbose").option("--port", "port", 80); let got = ""; for (const cmd of ["build", "serve", "test"]) prog.command(cmd + " [file]").describe(cmd).option("-o, --out", "out").option("--name", "name").option("--tag", "tag").option("-d, --debug").option("-q, --quiet").option("--level").option("--color").action((file: any, o: any) => { got = cmd + ":" + file + ":" + o.port + ":" + o.out + ":" + Object.keys(o).length; }); const k = a.indexOf("--"); prog.parse(["node", "tool", ...(k < 0 ? a : a.slice(0, k)).filter(x => x != "-v")]); h = hash(h, got); }
  h = hash(h, JSON.stringify(m) + JSON.stringify(g) + JSON.stringify(c.options) + c.args.join());
  if (i % 3 == 0) { let env = "# " + word() + "\n"; const n = 3 + rnd(8); for (let k = 0; k < n; k++) { const key = word().toUpperCase() + "_" + k; env += [key + "=" + word() + rnd(99), "export " + key + "=\"" + word() + " \\n " + word() + "\"", key + "='" + word() + " # not a comment'", key + "=" + word() + " # comment", key + "=\"line1\nline2 " + word() + "\"", key + "=", "  " + key + " = `" + word() + " 'x' \"y\"`  "][rnd(7)] + "\n\n".slice(rnd(2)); } const p = dotenv.parse(env); const tgt: any = {}; dotenv.populate(tgt, p); acc += Object.keys(tgt).length; h = hash(h, JSON.stringify(p)); }
}
console.log("ran", ran, "acc", acc, "hash", h);

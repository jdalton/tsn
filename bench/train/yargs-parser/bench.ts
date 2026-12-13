// yargs-parser: parse generated command lines (short / long flags, negation, arrays, counts, dotted keys, aliases, defaults,
// coercion, configuration switches, `--` and quoted strings).
import parser from "yargs-parser";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const flags = ["verbose", "output", "port", "host", "tag", "define", "watch", "color", "retry", "config.path", "user.name", "level"];
function cmd(): string[] {
  const a: string[] = [word()]; const n = 3 + rnd(12);
  for (let i = 0; i < n; i++) {
    const f = flags[rnd(flags.length)];
    switch (rnd(10)) {
      case 0: a.push("-v"); break;
      case 1: a.push("-abc"); break;
      case 2: a.push("--" + f + "=" + word()); break;
      case 3: a.push("--" + f, String(rnd(10000))); break;
      case 4: a.push("--no-" + f); break;
      case 5: a.push("-p", String(rnd(65536))); break;
      case 6: a.push("--tag", word(), word(), "--"+ "watch"); break;
      case 7: a.push("--define." + word() + "=" + rnd(99)); break;
      case 8: a.push(word() + ".txt"); break;
      default: a.push("--" + f.replace(".", "-") + "-" + word(), "0x" + rnd(255).toString(16));
    }
  }
  if (rnd(4) == 0) a.push("--", "--raw", word());
  return a;
}
const opts: any = { alias: { verbose: ["v"], port: ["p"], output: ["o", "out"] }, array: ["tag"], boolean: ["watch", "color", "a", "b"], count: ["v"], number: ["port", "retry"], string: ["host", "level"],
  default: { host: "localhost", retry: 3, color: true }, coerce: { level: (s: string) => String(s).toUpperCase() }, narg: { define: 1 }, configuration: { "camel-case-expansion": true, "dot-notation": true, "populate--": true } };
let h = 41, keys = 0, pos = 0;
for (let i = 0; i < 6000; i++) {
  const argv = cmd();
  const r: any = i % 4 == 0 ? parser(argv) : i % 4 == 1 ? parser(argv, opts) : i % 4 == 2 ? parser(argv.join(" ") + " --msg \"quoted " + word() + " text\" --s='x y'", opts) : parser.detailed(argv, { ...opts, configuration: { "strip-aliased": true, "strip-dashed": true, "duplicate-arguments-array": false, "parse-numbers": false } }).argv;
  keys += Object.keys(r).length; pos += r._.length + (r["--"] ? r["--"].length : 0);
  if (i % 5 == 0) h = hash(h, JSON.stringify(r));
}
console.log("keys", keys, "pos", pos, "hash", h);

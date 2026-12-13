// chalk: style generated log lines with chained styles, 256 / truecolor models, nested styles and template strings at
// every colour level; the escape sequences are counted and hashed.
import chalk, { Chalk } from "chalk";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const levels = [new Chalk({ level: 0 }), new Chalk({ level: 1 }), new Chalk({ level: 2 }), new Chalk({ level: 3 })];
const sev = ["debug", "info", "warn", "error"];
let h = 27, bytes = 0, esc = 0;
for (let i = 0; i < 100000; i++) {
  const c = levels[i % 4];
  const s = sev[rnd(4)], msg = word() + " " + word() + " " + rnd(1000);
  const tag = s == "error" ? c.bgRed.white.bold(" " + s.toUpperCase() + " ") : s == "warn" ? c.yellow.underline(s) : s == "info" ? c.cyan(s) : c.dim.italic(s);
  let line = c.gray("[" + (i % 24) + ":" + (i % 60) + "]") + " " + tag + " " + c.green("ok " + c.bold.blue(msg) + " tail") + " " + c.rgb(i % 256, (i * 7) % 256, 90).bgHex("#102030")(word());
  line += " " + c.ansi256(i % 256)(word()) + c.hex("#ff" + (i % 256).toString(16).padStart(2, "0") + "00").strikethrough("x") + c.bgAnsi256(17).whiteBright(` ${word()} `) + c.red("multi\nline " + c.reset("plain") + " back");
  if (i % 5 == 0) line += c.visible(c.inverse(c.hidden(word()) + c.overline("o")));
  bytes += line.length; for (let k = 0; k < line.length; k++) if (line.charCodeAt(k) == 27) esc++;
  if (i % 8 == 0) h = hash(h, line);
}
chalk.level = 2;
console.log("bytes", bytes, "esc", esc, "hash", h, JSON.stringify(chalk.red.bgBlue("z")));

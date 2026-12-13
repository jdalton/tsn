// picomatch: compile globs (stars, globstars, braces, extglobs, classes, negation) to matchers and regexps, match generated
// paths against them (plain, basename, dot, nocase), scan patterns and collect per-pattern match counts.
import picomatch from "picomatch";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const dirs = ["src", "lib", "test", "docs", "node_modules", ".git", "build", "packages", "utils", "core", "api", "ui"];
const exts = ["js", "ts", "tsx", "json", "md", "css", "test.js", "d.ts", "map", "txt"];
function path(): string {
  let p = ""; const d = rnd(5);
  for (let i = 0; i < d; i++) p += dirs[rnd(dirs.length)] + (rnd(6) == 0 ? "-" + rnd(9) : "") + "/";
  return p + (rnd(15) == 0 ? "." : "") + word() + (rnd(4) == 0 ? rnd(100) : "") + "." + exts[rnd(exts.length)];
}
const globs = ["*.js", "**/*.ts", "src/**", "**/test/**/*.test.js", "*.{js,ts,tsx}", "**/*.{json,md}", "!**/node_modules/**", "src/*/[a-m]*.ts", "**/@(core|api)/**", "lib/**/!(*.map)",
  "**/?(alpha|beta)*.css", "**/+(src|lib)/*", "{src,lib}/**/*.d.ts", "**/*[0-9].*", "docs/**/*.md", "**/.git/**", "packages/*/src/**/*.ts{,x}", "**/[!.]*.txt", "*/*/*", "**/{alpha,beta,gamma}{,[0-9]*}.js",
  "**/*.{test,spec}.js", "build/**/*.js.map", "**/utils/*.{js,ts}", "s*/**/z*", "**"];
const paths: string[] = [];
for (let i = 0; i < 3000; i++) paths.push(path());
let h = 6, total = 0;
for (let round = 0; round < 18; round++) {
  for (const g of globs) {
    const opts = round % 6 == 0 ? {} : round % 6 == 1 ? { dot: true } : round % 6 == 2 ? { nocase: true, basename: !g.includes("/") } : round % 6 == 3 ? { ignore: "**/build/**" } : round % 6 == 4 ? { nobrace: true, noextglob: true } : { bash: true, posix: true };
    const is = picomatch(g, opts);
    let n = 0;
    for (const p of paths) if (is(p)) n++;
    total += n;
    const re = picomatch.makeRe(g, opts);
    h = hash(h, g + ":" + n + ":" + re.source.length);
    const sc = picomatch.scan(g, { tokens: true, parts: true });
    h = hash(h, sc.base + "|" + sc.glob + "|" + sc.isGlob + sc.negated + (sc.parts ? sc.parts.length : 0));
  }
  const many = picomatch(["**/*.md", "src/**/*.ts", "!**/*.d.ts"], { dot: round % 2 == 0 });
  for (const p of paths) if (many(p)) total++;
  for (let i = 0; i < 300; i++) { if (picomatch.isMatch(paths[i], globs[(i + round) % globs.length])) total++; }
}
console.log("total", total, "hash", h);

// ignore + micromatch: test generated paths against .gitignore-style rule sets (negation, directories, anchors, globstars),
// and match / filter / capture with micromatch (braces, extglobs, classes, negation, options).
import ignore from "ignore";
import micromatch from "micromatch";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const dirs = ["src", "lib", "test", "node_modules", "dist", "build", ".git", "docs", "packages", "app", "core", ".cache"], exts = ["js", "ts", "tsx", "json", "md", "log", "map", "min.js", "d.ts", "snap", "png"];
function path(): string { let s = ""; const n = rnd(5); for (let i = 0; i < n; i++) s += (rnd(3) == 0 ? word() : dirs[rnd(dirs.length)]) + "/"; return s + (rnd(12) == 0 ? ".env" : rnd(15) == 0 ? "README" : word() + (rnd(4) == 0 ? "-" + rnd(99) : "") + "." + exts[rnd(exts.length)]); }
const ig = ignore().add("# deps\nnode_modules/\n/dist\nbuild/**\n*.log\n!important.log\n**/*.min.js\n.env*\n!.env.example\ndocs/**/*.png\n/packages/*/lib/\ntest/**/__snapshots__\n*.snap\n\\#notes\n[a-d]*.map\napp/**/alpha*\n!app/**/alpha-keep*\n");
const ig2 = ignore({ ignorecase: false }).add(["*", "!*/", "!*.ts", "!*.tsx", "*.d.ts", "/test/"]);
const globs = ["**/*.{js,ts}", "src/**/*.ts", "!**/node_modules/**", "**/+(alpha|beta)*.*", "*/*/?(a|b)*.json", "**/[a-e]*.@(md|log)", "**/*.!(png|map)", "{src,lib}/**/*", "**/.*", "**/*-[0-9]*.*", "packages/*/{src,lib}/**/*.{ts,tsx}", "**/!(*.min).js"];
const isMatchers = globs.map(g => micromatch.matcher(g, { dot: g.includes(".*") }));
let h = 103, ignored = 0, matched = 0, caps = 0;
for (let i = 0; i < 2500; i++) {
  const ps: string[] = []; for (let k = 0; k < 20; k++) ps.push(path());
  for (const p of ps) { if (ig.ignores(p)) ignored++; const t = ig.test(p); if (t.unignored) ignored += 2; if (ig2.ignores(p)) ignored++; }
  const kept = ig.filter(ps); h = hash(h, kept.join("|"));
  for (let g = 0; g < isMatchers.length; g++) if (isMatchers[g](ps[g])) matched++;
  const mm = micromatch(ps, [globs[i % globs.length], "!**/*.map"], { dot: true }), some = micromatch.some(ps, "**/*.md"), every = micromatch.every(ps, "**/*", { dot: true }), not = micromatch.not(ps, globs[(i + 3) % globs.length]);
  matched += mm.length + not.length + (some ? 1 : 0) + (every ? 1 : 0); h = hash(h, mm.join("|"));
  const c = micromatch.capture("**/*-*.*", ps[0]) ?? micromatch.capture("*/*.*", ps[0]); if (c) { caps += c.length; h = hash(h, c.join(",")); }
  if (i % 50 == 0) h = hash(h, micromatch.braces("f{a,b}/{1..3}/x{01..10..3}", { expand: true }).join(" ") + micromatch.makeRe(globs[i / 50 % globs.length]).source + micromatch.scan(globs[i / 50 % globs.length]).base);
}
console.log("ignored", ignored, "matched", matched, "captures", caps, "hash", h);

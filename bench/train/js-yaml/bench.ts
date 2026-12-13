// js-yaml: dump generated configuration trees to YAML (block and flow styles, quoting, multi-line scalars, anchors for
// repeated objects), load them back, and load hand-shaped YAML (anchors / aliases / merge keys, tags, documents, comments).
import * as yaml from "js-yaml";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function gen(d: number): any {
  switch (rnd(d <= 0 ? 6 : 9)) {
    case 0: return rnd(100000) - 5000;
    case 1: return rnd(100000) / 64;
    case 2: return word();
    case 3: return rnd(2) == 0;
    case 4: return rnd(3) == 0 ? null : word() + ": " + word() + " #" + rnd(9);
    case 5: return rnd(3) == 0 ? "line one " + word() + "\nline two " + word() + "\n" : rnd(2) == 0 ? "0" + rnd(100) : "yes";
    case 6: { const a: any[] = []; const n = rnd(6); for (let i = 0; i < n; i++) a.push(gen(d - 1)); return a; }
    default: { const o: any = {}; const n = 1 + rnd(6); for (let i = 0; i < n; i++) o[word() + (rnd(4) == 0 ? " " : "_") + i] = gen(d - 1); return o; }
  }
}
let h = 36, bytes = 0, same = 0, docs = 0;
for (let i = 0; i < 3600; i++) {
  const v = gen(4);
  const shared = { host: word(), port: rnd(9000) };
  const root = { v, a: shared, b: shared, list: [shared, v] };
  const t = i % 3 == 0 ? yaml.dump(root) : i % 3 == 1 ? yaml.dump(root, { flowLevel: 2, sortKeys: true, lineWidth: 60 }) : yaml.dump(root, { noRefs: true, indent: 4, quotingType: '"', forceQuotes: i % 2 == 0 });
  bytes += t.length; h = hash(h, t);
  if (JSON.stringify(yaml.load(t)) === JSON.stringify(root)) same++;
}
for (let i = 0; i < 4500; i++) {
  const t = "# deployment " + i + "\ndefaults: &def\n  image: app:" + i + "\n  replicas: " + (i % 5) + "\n  env: [A, B, \"C " + word() + "\"]\n  limits: {cpu: 0." + (i % 9) + ", mem: " + (64 << (i % 4)) + "Mi}\n" +
    "services:\n  - name: " + word() + "\n    <<: *def\n    replicas: 0x1F\n    when: 2026-01-" + (10 + i % 18) + "T10:00:00Z\n    script: |\n      echo " + word() + "\n      exit 0\n    note: >-\n      folded " + word() + "\n      text\n" +
    "  - {name: " + word() + ", <<: *def, tags: [x, y], bin: aGVsbG8=, n: ~, f: .inf, e: 1e3, o: 0o17, s: !!str 123}\n";
  const o: any = yaml.load(t);
  h = hash(h, JSON.stringify(o.services[0]) + o.services[1].image + o.services[1].e + o.services[1].o + typeof o.services[1].s + (o.services[0].when instanceof Date ? o.services[0].when.getTime() : "?"));
  if (i % 10 == 0) { const all = yaml.loadAll("---\na: " + i + "\n---\n- b\n- c\n...\n---\n" + word() + "\n"); docs += all.length; }
}
let errs = 0;
for (const bad of ["a: [1, 2", "a: b: c", "- a\n b", "key: *missing", "\tx: 1"]) { try { yaml.load(bad); } catch (e: any) { errs++; h = hash(h, e.name + (e.reason ?? "")); } }
console.log("bytes", bytes, "same", same, "docs", docs, "errs", errs, "hash", h);

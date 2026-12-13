// toposort + splaytree + source-map (the Mozilla package): order generated dependency graphs (and detect cycles), drive a
// splay tree with inserts / finds / removals / range walks, and build then query source maps.
import toposortNs from "toposort";
import SplayTreeNs from "splaytree";
import sourceMapNs from "source-map";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const toposort: any = (toposortNs as any).default ?? toposortNs, SplayTree: any = (SplayTreeNs as any).default ?? SplayTreeNs, sm: any = (sourceMapNs as any).default ?? sourceMapNs;
let h = 181, acc = 0, cycles = 0;
for (let round = 0; round < 30; round++) {
  const nodes: string[] = []; for (let i = 0; i < 500; i++) nodes.push("n" + i); const edges: [string, string][] = [];
  for (let i = 0; i < 2500; i++) { const a = rnd(500), b = rnd(500); if (a != b) edges.push(round % 5 == 4 && i % 600 == 0 ? ["n" + Math.max(a, b), "n" + Math.min(a, b)] : ["n" + Math.min(a, b), "n" + Math.max(a, b)]); }
  try { const o = toposort.array(nodes, edges); const pos = new Map<string, number>(); o.forEach((n: string, i: number) => pos.set(n, i)); let good = 0; for (const [a, b] of edges) if (pos.get(a)! < pos.get(b)!) good++; acc += good; h = hash(h, o.slice(0, 20).join(",") + ":" + toposort(edges.slice(0, 300)).length); } catch (e: any) { cycles++; h = hash(h, String(e.message).slice(0, 30)); }
  const t = new SplayTree((a: number, b: number) => a - b); for (let i = 0; i < 20000; i++) { const k = rnd(50000); switch (i % 5) { case 0: case 1: case 2: t.add(k, i); break; case 3: if (t.find(k)) acc++; break; default: t.remove(k); } }
  let walk = 0; t.range(1000, 3000, (n: any) => { walk += n.key; }); const keys = t.keys(); acc += t.size + walk % 1000; h = hash(h, t.min() + ":" + t.max() + ":" + keys.length + ":" + keys[keys.length >> 1] + ":" + t.pop().key + ":" + (t.next(t.minNode())?.key ?? -1));
  const gen = new sm.SourceMapGenerator({ file: "out.js", sourceRoot: "/src/" }); let line = 1, col = 0;
  for (let i = 0; i < 4000; i++) { col += 1 + rnd(30); if (rnd(6) == 0) { line++; col = rnd(4); } gen.addMapping({ generated: { line, column: col }, original: { line: 1 + rnd(900), column: rnd(120) }, source: words[rnd(5)] + ".ts", name: rnd(3) == 0 ? word() : undefined }); }
  gen.setSourceContent("alpha.ts", "// " + word()); const json = gen.toString(); const c = new sm.SourceMapConsumer(JSON.parse(json)); let q = 0, n = 0; for (let i = 0; i < 1500; i++) { const o = c.originalPositionFor({ line: 1 + rnd(line), column: rnd(200), bias: i % 2 ? sm.SourceMapConsumer.LEAST_UPPER_BOUND : sm.SourceMapConsumer.GREATEST_LOWER_BOUND }); if (o.source) { q += o.line + o.column; n += o.name ? 1 : 0; } if (i % 10 == 0) { const g = c.generatedPositionFor({ source: "/src/" + words[rnd(5)] + ".ts", line: 1 + rnd(900), column: 0 }); q += g.line ?? 0; } }
  let cnt = 0; c.eachMapping(() => { cnt++; }); h = hash(h, json.length + ":" + q + ":" + n + ":" + cnt + ":" + c.sources.length);
}
console.log("acc", acc, "cycles", cycles, "hash", h);

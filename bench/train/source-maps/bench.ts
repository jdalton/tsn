// source-map-js + @jridgewell/gen-mapping + @jridgewell/trace-mapping: generate source maps for generated "compiled" files
// (mappings, names, sources content), serialise them, and look positions up both ways through consumers and trace maps.
import sourceMap from "source-map-js";
import { GenMapping, addMapping, setSourceContent, toEncodedMap, toDecodedMap, maybeAddMapping } from "@jridgewell/gen-mapping";
import { TraceMap, originalPositionFor, generatedPositionFor, eachMapping, sourceContentFor, allGeneratedPositionsFor, LEAST_UPPER_BOUND } from "@jridgewell/trace-mapping";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const { SourceMapGenerator, SourceMapConsumer, SourceNode } = sourceMap as any;
let h = 133, lookups = 0, hits = 0, bytes = 0;
for (let f = 0; f < 200; f++) {
  const gen = new SourceMapGenerator({ file: "out" + f + ".js", sourceRoot: "src/" }), gm = new GenMapping({ file: "out" + f + ".js" });
  const sources = ["a" + f + ".ts", "lib/b" + f + ".ts", "c.ts"]; for (const s of sources) { gen.setSourceContent(s, "// " + s + "\n" + word()); setSourceContent(gm, s, "// " + s + "\n" + word()); }
  const lines = 150 + rnd(200), oline = [1, 1, 1]; const probes: [number, number][] = [];
  for (let line = 1; line <= lines; line++) { let col = 0; const segs = rnd(9); for (let k = 0; k < segs; k++) { col += 1 + rnd(12); const si = rnd(3); oline[si] += rnd(3); const oc = rnd(80), name = rnd(3) == 0 ? word() : undefined;
      gen.addMapping({ generated: { line, column: col }, source: sources[si], original: { line: oline[si], column: oc }, name }); (k % 2 ? addMapping : maybeAddMapping)(gm, { generated: { line, column: col }, source: sources[si], original: { line: oline[si], column: oc }, name } as any); if (rnd(10) == 0) probes.push([line, col + rnd(3)]); } }
  const json = gen.toString(), enc = toEncodedMap(gm); bytes += json.length + (enc.mappings as string).length; h = hash(h, json.slice(0, 2000) + (enc.mappings as string).length + toDecodedMap(gm).mappings.length);
  const con = new SourceMapConsumer(JSON.parse(json)), tm = new TraceMap(enc as any);
  for (const [line, column] of probes) { lookups++; const o = con.originalPositionFor({ line, column }), t = originalPositionFor(tm, { line, column });
    if (o.source) { hits++; const g = con.generatedPositionFor({ source: o.source, line: o.line, column: o.column }), g2 = generatedPositionFor(tm, { source: t.source!, line: t.line!, column: t.column! }); h = hash(h, o.source + ":" + o.line + ":" + o.column + ":" + (o.name ?? "") + ">" + g.line + ":" + g.column + "|" + t.line + ":" + t.column + ">" + g2.line + ":" + g2.column); } }
  let n = 0; con.eachMapping((m: any) => { n += m.generatedColumn & 1; }, null, SourceMapConsumer.ORIGINAL_ORDER); eachMapping(tm, m => { n += m.generatedLine & 1; });
  h = hash(h, n + ":" + con.sources.join(",") + ":" + (con.sourceContentFor(con.sources[0]) ?? "").length + ":" + (sourceContentFor(tm, sources[1]) ?? "").length + ":" + con.allGeneratedPositionsFor({ source: con.sources[0], line: 3 }).length + ":" + allGeneratedPositionsFor(tm, { source: sources[0], line: 3, column: 0, bias: LEAST_UPPER_BOUND }).length);
  if (f % 6 == 0) { const node = new SourceNode(1, 0, "a.ts", [new SourceNode(1, 0, "a.ts", "function " + word() + "() {\n", word()), new SourceNode(2, 2, "a.ts", ["return ", new SourceNode(2, 9, "b.ts", String(rnd(99))), ";\n"]), "}\n"]); node.prepend("/* gen */\n"); const r = node.toStringWithSourceMap({ file: "n.js" }); h = hash(h, r.code + r.map.toString()); }
}
console.log("lookups", lookups, "hits", hits, "bytes", bytes, "hash", h);

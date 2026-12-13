// diff: line, word, character, sentence, JSON and array diffs between generated document versions; unified patches are
// created, parsed, applied and reversed.
import { diffLines, diffWords, diffWordsWithSpace, diffChars, diffSentences, diffJson, diffArrays, diffTrimmedLines, createTwoFilesPatch, structuredPatch, parsePatch, applyPatch, reversePatch, formatPatch, convertChangesToXML } from "diff";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function line(): string { let s = ""; const n = 3 + rnd(9); for (let i = 0; i < n; i++) s += (i ? " " : "") + word(); return s + (rnd(5) == 0 ? "." : ""); }
function mutate(lines: string[]): string[] {
  const out: string[] = [];
  for (const l of lines) {
    const k = rnd(14);
    if (k == 0) continue;
    if (k == 1) out.push(line());
    if (k == 2) { const w = l.split(" "); w[rnd(w.length)] = word().toUpperCase(); out.push(w.join(" ")); continue; }
    if (k == 3) { out.push("  " + l + " "); continue; }
    out.push(l);
  }
  return out;
}
let h = 24, changes = 0, hunks = 0, applied = 0;
function tally(cs: any[]): void { for (const c of cs) { changes++; h = (h * 31 + (c.added ? 1 : c.removed ? 2 : 3) + (c.count ?? 0)) | 0; } }
for (let i = 0; i < 100; i++) {
  const a: string[] = []; const n = 60 + rnd(120); for (let k = 0; k < n; k++) a.push(line());
  const b = mutate(a);
  const ta = a.join("\n") + "\n", tb = b.join("\n") + "\n";
  tally(diffLines(ta, tb)); tally(diffTrimmedLines(ta, tb)); tally(diffLines(ta, tb, { ignoreWhitespace: true, newlineIsToken: i % 2 == 0 }));
  tally(diffArrays(a, b));
  const pa = a.slice(0, 12).join(" "), pb = b.slice(0, 12).join(" ");
  const w = diffWords(pa, pb); tally(w); tally(diffWordsWithSpace(pa, pb)); tally(diffSentences(pa, pb)); tally(diffChars(pa.slice(0, 160), pb.slice(0, 160), { ignoreCase: i % 3 == 0 }));
  h = hash(h, convertChangesToXML(w).slice(0, 300));
  tally(diffJson({ id: i, lines: a.slice(0, 20), meta: { n, tags: [word(), word()] } }, { id: i, lines: b.slice(0, 20), meta: { n: b.length, tags: [word()] }, extra: true }));
  const patch = createTwoFilesPatch("a/doc" + i + ".txt", "b/doc" + i + ".txt", ta, tb, "old", "new", { context: 1 + (i % 4) });
  h = hash(h, patch);
  const parsed = parsePatch(patch); hunks += parsed[0].hunks.length;
  const res = applyPatch(ta, parsed[0]); if (res === tb) applied++;
  const rev = applyPatch(tb, reversePatch(parsed[0])); if (rev === ta) applied++;
  const sp = structuredPatch("x", "y", ta, tb, "", "", { context: 0 }); hunks += sp.hunks.length; h = hash(h, formatPatch(sp).slice(0, 500));
  const fuzzy = applyPatch("intro line\n" + ta, patch, { fuzzFactor: 2 }); if (fuzzy !== false) applied++;
}
console.log("changes", changes, "hunks", hunks, "applied", applied, "hash", h);

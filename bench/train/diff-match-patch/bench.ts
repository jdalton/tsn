// diff-match-patch: character diffs between generated texts and their edited versions (semantic and efficiency cleanup,
// line mode), fuzzy match of patterns, patch creation / text form / application to drifted texts, Levenshtein from diffs.
import DMP from "diff-match-patch";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const dmp = new (DMP as any)(); dmp.Diff_Timeout = 0;
function text(n: number): string { let s = ""; for (let i = 0; i < n; i++) s += word() + (rnd(9) == 0 ? ".\n" : rnd(7) == 0 ? ", " : " "); return s; }
function edit(s: string, n: number): string { for (let k = 0; k < n; k++) { const p = rnd(s.length + 1), len = rnd(12); switch (rnd(4)) { case 0: s = s.slice(0, p) + word() + " " + s.slice(p); break; case 1: s = s.slice(0, p) + s.slice(p + len); break; case 2: s = s.slice(0, p) + word().toUpperCase() + s.slice(p + len); break; default: { const q = rnd(s.length + 1); const chunk = s.slice(p, p + 20); s = s.slice(0, p) + s.slice(p + 20); s = s.slice(0, q) + chunk + s.slice(q); } } } return s; }
let h = 136, ops = 0, lev = 0, applied = 0, matches = 0;
for (let i = 0; i < 600; i++) {
  const a = text(40 + rnd(160)), b = edit(a, 1 + rnd(12)), c = edit(a, 2);
  const d = dmp.diff_main(a, b); if (i % 2 == 0) dmp.diff_cleanupSemantic(d); else dmp.diff_cleanupEfficiency(d);
  ops += d.length; lev += dmp.diff_levenshtein(d); if (dmp.diff_text1(d) !== a || dmp.diff_text2(d) !== b) lev += 1e9;
  h = hash(h, dmp.diff_toDelta(d).slice(0, 300) + ":" + dmp.diff_prettyHtml(d).length + ":" + dmp.diff_xIndex(d, a.length >> 1) + ":" + dmp.diff_commonPrefix(a, b) + ":" + dmp.diff_commonSuffix(a, b));
  const patches = dmp.patch_make(a, d), ptxt = dmp.patch_toText(patches), [res, flags] = dmp.patch_apply(dmp.patch_fromText(ptxt), c);
  applied += flags.filter((x: boolean) => x).length; h = hash(h, ptxt.length + ":" + flags.join("") + ":" + res.length + (dmp.patch_apply(patches, a)[0] === b));
  const pat = a.substr(rnd(Math.max(1, a.length - 20)), 8 + rnd(20)), m = dmp.match_main(b, edit(pat, 1).slice(0, 32), rnd(b.length)); if (m >= 0) matches++; h = hash(h, String(m));
  if (i % 10 == 0) { const la = dmp.diff_linesToChars_(a, b), ld = dmp.diff_main(la.chars1, la.chars2, false); dmp.diff_charsToLines_(ld, la.lineArray); ops += ld.length; h = hash(h, String(dmp.diff_main(a, b, true).length)); }
}
console.log("ops", ops, "levenshtein", lev, "applied", applied, "matches", matches, "hash", h);

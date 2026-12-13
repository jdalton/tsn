// syllable + double-metaphone + metaphone + soundex-code + keyword-extractor: syllable counts, phonetic keys and
// keyword extraction over generated English-like text. (sbd, a sentence splitter, is left out: it loads sanitize-html,
// which loads htmlparser2, a library of the table.)
import { syllable } from "syllable";
import { doubleMetaphone } from "double-metaphone";
import { metaphone } from "metaphone";
import { soundex } from "soundex-code";
import keNs from "keyword-extractor";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const ke: any = (keNs as any).extract ? keNs : (keNs as any).default;
const eng = ["knight", "philosophy", "through", "rhythm", "queue", "Schmidt", "caesar", "xylophone", "beautiful", "wright", "pneumonia", "business", "the", "of", "and", "is", "a", "people", "language", "thought", "science", "character", "psychology", "would", "little", "important", "example", "Thomas", "gnome", "which", "because", "between", "station", "Mr.", "Dr.", "U.S.", "e.g.", "3.14", "question", "company", "extraordinary", "naive", "jalapeno", "choir", "ghost", "llama", "judge", "write", "michael"];
function text(n: number): string { let s = ""; for (let i = 0; i < n; i++) { const w = rnd(4) == 0 ? word() : eng[rnd(eng.length)]; s += (i == 0 || /[.!?] $/.test(s) ? w[0].toUpperCase() + w.slice(1) : w) + (rnd(9) == 0 ? [". ", "! ", "? ", "... ", ".\n"][rnd(5)] : rnd(15) == 0 ? ", " : " "); } return s.trim() + "."; }
let h = 224, syl = 0, sents = 0, kws = 0;
for (let i = 0; i < 1500; i++) {
  const t = text(40 + rnd(80)), ws = t.split(/[^A-Za-z]+/).filter(Boolean);
  let s = ""; for (const w of ws) { const n = syllable(w); syl += n; const dm = doubleMetaphone(w); s += n + dm[0] + (dm[1] != dm[0] ? "/" + dm[1] : "") + metaphone(w) + soundex(w, 4 + (n & 1)) + " "; }
  const ss = t.split(/[.!?]+\s/); sents += ss.length;
  const k = ke.extract(t, { language: "english", remove_digits: true, return_changed_case: i % 2 == 0, remove_duplicates: i % 3 != 0, return_chained_words: i % 5 == 0 }); kws += k.length;
  h = hash(h, s + "|" + ss.length + ":" + (ss[ss.length >> 1] || "") + "|" + k.length + ":" + k.slice(0, 6).join(",") + "|" + syllable(t));
}
console.log("syllables", syl, "sentences", sents, "keywords", kws, "hash", h);

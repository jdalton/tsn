// talisman + stemmer: string distances (Levenshtein, Damerau, Jaro-Winkler, Jaccard, Dice), phonetic codes
// (Caverphone, NYSIIS, Daitch-Mokotoff, Cologne), stemmers (Porter, Lancaster, Porter 2), n-grams and tokenizers, over
// generated English-like words. (hypher's hyphenation was part of this; its pattern package has no licence:
// ../_license/README.md.)
import levenshteinNs from "talisman/metrics/levenshtein.js";
import damerauNs from "talisman/metrics/damerau-levenshtein.js";
import jaroWinklerNs from "talisman/metrics/jaro-winkler.js";
import jaccardNs from "talisman/metrics/jaccard.js";
import diceNs from "talisman/metrics/dice.js";
import caverphoneNs from "talisman/phonetics/caverphone.js";
import nysiisNs from "talisman/phonetics/nysiis.js";
import daitchNs from "talisman/phonetics/daitch-mokotoff.js";
import cologneNs from "talisman/phonetics/german/cologne.js";
import porterNs from "talisman/stemmers/porter.js";
import lancasterNs from "talisman/stemmers/lancaster.js";
import ngramsNs from "talisman/tokenizers/ngrams/index.js";
import wordsNs from "talisman/tokenizers/words/index.js";
import { stemmer } from "stemmer";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const d = (m: any) => m.default ?? m, levenshtein = d(levenshteinNs), damerau = d(damerauNs), jaroWinkler = d(jaroWinklerNs), jaccard = d(jaccardNs), dice = d(diceNs), caverphone = d(caverphoneNs), nysiis = d(nysiisNs), daitch = d(daitchNs), cologne = d(cologneNs), porter = d(porterNs), lancaster = d(lancasterNs), ngrams = d(ngramsNs), tokenize = d(wordsNs);
const eng = ["knight", "philosophy", "through", "rhythm", "queue", "schmidt", "caesar", "xylophone", "beautiful", "wright", "pneumonia", "business", "people", "language", "thought", "science", "character", "psychology", "important", "example", "thomas", "station", "question", "company", "extraordinary", "running", "happiness", "relational", "conditional", "generously", "organization", "hyphenation", "international", "responsibility", "communication", "representative"];
const w = () => rnd(4) == 0 ? word() : eng[rnd(eng.length)], typo = (s: string) => { const i = rnd(s.length); return rnd(2) ? s.slice(0, i) + s.slice(i + 1) : s.slice(0, i) + s[(i + 1) % s.length] + s[i] + s.slice(i + 2); };
let h = 279, acc = 0;
for (let i = 0; i < 9000; i++) {
  const a = w(), b = rnd(3) ? typo(a) : w();
  let s = levenshtein(a, b) + ":" + damerau(a, b) + ":" + jaroWinkler(a, b).toFixed(5) + ":" + jaccard(a, b).toFixed(5) + ":" + dice(a, b).toFixed(5) + "|" + caverphone(a) + ":" + nysiis(a) + ":" + daitch(a).join("/") + ":" + cologne(a) + "|" + porter(a) + ":" + lancaster(a) + ":" + stemmer(a) + ":" + stemmer(b + "ing");
  if (i % 8 == 0) { const text = Array.from({ length: 12 }, w).join(" ") + ". " + a + "'s " + b + "-" + a + "!"; s += "|" + ngrams(2, a).join(",") + ":" + ngrams(3, tokenize(text)).length + ":" + tokenize(text).length; }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);

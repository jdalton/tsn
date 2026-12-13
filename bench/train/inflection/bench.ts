// inflection + stemmer + franc + sentiment + string-similarity: inflect generated identifiers and nouns, stem words, detect
// the language of generated sentences, score sentiment and rank fuzzy string matches.
import inflectionNs from "inflection";
import { stemmer } from "stemmer";
import { franc, francAll } from "franc";
import SentimentNs from "sentiment";
import simNs from "string-similarity";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const inflection: any = (inflectionNs as any).default ?? inflectionNs, Sentiment: any = (SentimentNs as any).default ?? SentimentNs, sim: any = (simNs as any).default ?? simNs;
const nouns = ["person", "octopus", "category", "matrix", "status", "child", "analysis", "bus", "quiz", "mouse", "knife", "potato", "criterion", "sheep", "datum", "index", "wolf", "box", "day", "user_account", "address", "ox", "series", "tooth", "hero"];
const feel = ["good", "bad", "awesome", "terrible", "love", "hate", "happy", "sad", "great", "awful", "not", "very", "the", "movie", "was", "food", "is", "really", "amazing", "boring", "disaster", "win", "fails", "like", "ugly", "beautiful"];
const langs = ["the quick brown fox jumps over the lazy dog and runs away from the angry farmer who is chasing it", "der schnelle braune Fuchs springt über den faulen Hund und läuft vor dem wütenden Bauern davon der ihn jagt", "le renard brun rapide saute par-dessus le chien paresseux et s'enfuit loin du fermier en colère qui le poursuit", "el rápido zorro marrón salta sobre el perro perezoso y huye del granjero enojado que lo persigue", "de snelle bruine vos springt over de luie hond en rent weg van de boze boer die hem achtervolgt", "la volpe marrone veloce salta sopra il cane pigro e scappa dal contadino arrabbiato che la insegue", "быстрая коричневая лиса прыгает через ленивую собаку и убегает от сердитого фермера", "szybki brązowy lis przeskakuje nad leniwym psem i ucieka przed wściekłym rolnikiem który go goni"];
const sentiment = new Sentiment(); let h = 172, acc = 0;
for (let i = 0; i < 9000; i++) {
  const n = nouns[i % nouns.length], w2 = word() + "_" + n + "_" + word();
  const a = inflection.pluralize(n) + inflection.singularize(inflection.pluralize(n)) + inflection.camelize(w2, i % 2 == 0) + inflection.underscore(inflection.camelize(w2)) + inflection.humanize(w2) + inflection.dasherize(w2) + inflection.titleize(w2) + inflection.tableize(inflection.classify(w2)) + inflection.ordinalize("the " + (i % 120) + " " + n) + inflection.inflect(n, i % 3) + inflection.transform(w2, ["pluralize", "capitalize", "dasherize"]) + inflection.foreignKey(inflection.camelize(n));
  let st = ""; for (let k = 0; k < 12; k++) st += stemmer(words[(i + k * 7) % words.length] + ["ing", "ed", "ation", "ness", "ies", "ful", "ly", "izer", "ment", "s", "", "ously"][k]) + " ";
  let text = ""; for (let k = 0; k < 14; k++) text += feel[rnd(feel.length)] + " "; const sc = sentiment.analyze(text, i % 50 == 0 ? { extras: { movie: 2, food: -1 } } : undefined);
  acc += sc.score + sc.words.length + sc.tokens.length; h = hash(h, a + st + sc.comparative.toFixed(4) + sc.positive.join());
  if (i % 12 == 0) { const s = langs[(i / 12) % langs.length], cut = s.split(" ").slice(i % 3).join(" "); const l = franc(cut), all = francAll(cut, i % 24 == 0 ? { only: ["eng", "deu", "fra", "spa", "nld", "ita", "rus", "pol"] } : { minLength: 5 }); h = hash(h, l + all.length + all[0][0] + (all.length > 1 ? all[1][1] : 0).toFixed(4)); }
  if (i % 6 == 0) { const cands = [word() + n, n + "s", word(), w2, n.slice(1) + word()], bm = sim.findBestMatch(n + word().slice(0, 2), cands); acc += bm.bestMatchIndex; h = hash(h, bm.bestMatch.rating.toFixed(5) + sim.compareTwoStrings(w2, cands[i % 5]).toFixed(5)); }
}
console.log("acc", acc, "hash", h);

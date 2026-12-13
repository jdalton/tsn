// pluralize: pluralize / singularize generated nouns (regular, irregular, uncountable, compound, mixed case), count-aware
// phrases, plural / singular tests and custom rules.
import pluralize from "pluralize";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const nouns = ["person", "child", "mouse", "goose", "ox", "leaf", "knife", "analysis", "criterion", "datum", "matrix", "index", "cactus", "sheep", "fish", "series", "news", "equipment", "bus", "box", "quiz", "city", "boy", "hero", "photo", "wolf", "man", "woman", "tooth", "foot", "status", "alias", "octopus", "vertex", "axis", "crisis", "thesis", "phenomenon", "formula", "stimulus", "syllabus", "bureau", "die", "passerby", "safe", "roof", "half", "potato", "zero", "money"];
function noun(): string { const k = rnd(8); const n = nouns[rnd(nouns.length)]; return k == 0 ? n.toUpperCase() : k == 1 ? n[0].toUpperCase() + n.slice(1) : k == 2 ? word() + " " + n : k == 3 ? word() + n.slice(-3) : n; }
pluralize.addIrregularRule("regex", "regexii"); pluralize.addUncountableRule("paper"); pluralize.addPluralRule(/gex$/i, "gexii"); pluralize.addSingularRule(/singles$/i, "singular");
let h = 59, acc = 0;
for (let i = 0; i < 100000; i++) {
  const n = noun();
  const p = pluralize.plural(n), s = pluralize.singular(p);
  acc += (pluralize.isPlural(p) ? 1 : 0) + (pluralize.isSingular(s) ? 2 : 0) + (s.toLowerCase() === n.toLowerCase() ? 4 : 0);
  if (i % 4 == 0) h = hash(h, p + "|" + s + "|" + pluralize(n, i % 5, true) + "|" + pluralize(p, 1) + "|" + pluralize(word(), rnd(3)));
}
console.log("acc", acc, "hash", h, pluralize("regex", 2), pluralize("paper", 3, true), pluralize.singular("singles"));

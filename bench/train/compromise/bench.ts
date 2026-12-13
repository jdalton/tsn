// compromise: natural-language processing of generated English sentences: tagging, nouns / verbs / adjectives, tense and
// number conversion, matching with patterns, contractions, numbers, normalisation and JSON output.
import nlp from "compromise";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const subj = ["the old captain", "Dr. Alice Johnson", "my neighbor's dogs", "three small children", "a tired engineer", "they", "the United Nations", "she"], verbs = ["walked to", "is building", "will quickly review", "didn't see", "has eaten", "sold", "wants to visit", "can't remember"], objs = ["the red house in Paris", "twenty-five apples", "a very long report", "his sister's car", "the 3rd proposal on Monday", "two hundred dollars", "some beautiful old books", "Toronto next week"], tails = ["yesterday.", "before 5pm!", "and smiled.", "because it was raining?", "at Google.", "for $20.", "with great care.", "in March 2021."];
function sent(): string { return subj[rnd(8)] + " " + verbs[rnd(8)] + " " + objs[rnd(8)] + " " + tails[rnd(8)]; }
let h = 154, terms = 0, found = 0;
for (let i = 0; i < 50; i++) {
  const text = sent().replace(/^./, c => c.toUpperCase()) + " " + sent().replace(/^./, c => c.toUpperCase()) + " I'm sure we'll " + ["go", "win", "eat"][rnd(3)] + " " + rnd(40) + " times.";
  const doc = nlp(text); terms += doc.terms().length;
  const s = doc.nouns().out("array").join("|") + "#" + doc.verbs().out("array").join("|") + "#" + doc.adjectives().out("array").join("|") + "#" + doc.people().out("array").join("|") + "#" + doc.places().out("array").join("|") + "#" + doc.numbers().out("array").join("|") + "#" + doc.organizations().out("array").join("|");
  const m = doc.match("#Determiner #Adjective+ #Noun"), m2 = doc.match("(walked|sold|eaten) .? [#Noun+]", 0), m3 = doc.if("#Value").match("#Value+ #Plural"); found += m.length + m2.length + m3.length;
  h = hash(h, s + "~" + m.out("array").join("|") + "~" + m2.text() + "~" + m3.text());
  h = hash(h, nlp(text).verbs().toPastTense().all().text() + nlp(text).verbs().toFutureTense().all().text() + nlp(text).nouns().toPlural().all().text() + nlp(text).contractions().expand().all().text() + nlp(text).numbers().toNumber().all().text() + nlp(text).normalize({ punctuation: true, case: true, possessives: true }).out("text") + nlp(text).sentences().toNegative().text().length);
  if (i % 10 == 0) h = hash(h, JSON.stringify(doc.sentences().eq(0).json({ offset: false })[0].terms.map((t: any) => t.text + ":" + t.tags.slice().sort().join(","))) + doc.has("#Money") + doc.match("#Person+").replaceWith("someone").all().text().length + doc.wordCount());
}
console.log("terms", terms, "found", found, "hash", h, nlp("walks").verbs().conjugate()[0].PastTense, nlp.tokenize("Hello there Mr. Smith. How are you?").length);

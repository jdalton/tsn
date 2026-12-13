// autolinker + graphemer + transliteration + voca + stopword + shell-quote: link detection in text, grapheme cluster
// splitting, transliteration / slugs, string case and formatting helpers, stop-word removal and shell word parsing.
import AutolinkerNs from "autolinker";
import GraphemerNs from "graphemer";
import { transliterate, slugify } from "transliteration";
import vNs from "voca";
import { removeStopwords, eng, deu, fra } from "stopword";
import { parse as shParse, quote as shQuote } from "shell-quote";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Autolinker: any = (AutolinkerNs as any).link ? AutolinkerNs : (AutolinkerNs as any).default, Graphemer: any = (GraphemerNs as any).default ?? GraphemerNs, v: any = (vNs as any).camelCase ? vNs : (vNs as any).default;
const splitter = new (Graphemer.default ?? Graphemer)(), intl = ["Ærøskøbing", "Straße über", "Привет мир", "你好世界", "こんにちは", "café déjà vu", "Ελληνικά", "naïve façade", "İstanbul’da", "👨‍👩‍👧‍👦 family 🇩🇪 flag 👍🏽", "é combining", "한국어"], stop = ["the", "a", "of", "and", "is", "in", "der", "und", "le", "et", "this", "that", "with"];
function text(): string { let s = ""; for (let i = 0; i < 12 + rnd(20); i++) { const k = rnd(12); s += (k == 0 ? "https://www." + word() + ".com/" + word() + "?a=" + rnd(9) + (rnd(2) ? "." : "") : k == 1 ? word() + "@" + word() + ".org" : k == 2 ? "www." + word() + ".net/path_(x)" : k == 3 ? "@" + word() + rnd(99) : k == 4 ? "#" + word() : k == 5 ? "(555) 123-" + (1000 + rnd(9000)) : k == 6 ? intl[rnd(intl.length)] : k < 9 ? stop[rnd(stop.length)] : word()) + " "; } return s; }
let h = 245, links = 0, clusters = 0;
for (let i = 0; i < 1300; i++) {
  const t = text(); let s = "";
  const linked = Autolinker.link(t, { newWindow: i % 2 == 0, stripPrefix: i % 3 == 0, truncate: { length: 24, location: "smart" }, mention: "twitter", hashtag: "twitter", phone: true, className: "lnk" }), found = Autolinker.parse(t, { urls: true, email: true, mention: "twitter", hashtag: "twitter", phone: true }); links += found.length; s += linked.length + ":" + found.map((m: any) => m.getType()[0] + m.getOffset()).join(",");
  const g = splitter.splitGraphemes(t); clusters += g.length; s += "|" + g.length + ":" + splitter.countGraphemes(t.slice(0, 40)) + ":" + g.slice(-6).reverse().join("");
  s += "|" + transliterate(t).length + ":" + transliterate(intl[i % intl.length]) + ":" + slugify(t.slice(0, 60), { lowercase: i % 2 == 0, separator: i % 3 ? "-" : "_", trim: true });
  const w = word() + " " + word() + "-" + word() + "_" + intl[i % intl.length]; s += "|" + v.camelCase(w) + v.kebabCase(w) + v.snakeCase(w) + v.titleCase(w) + v.swapCase(w.slice(0, 9)) + v.truncate(t, 30) + v.prune(t, 30) + v.slugify(w) + v.latinise(w) + v.countWords(t) + v.words(t).length + v.sprintf("%05.1f|%-8s|%x|%+d", i / 7, word(), i, i - 500) + v.wordWrap(t.slice(0, 80), { width: 20, newLine: "/" }).length + v.escapeHtml("<" + w + "&>") + v.reverseGrapheme(intl[i % intl.length]) + v.pad(word(), 12, "*") + v.stripTags("<b>" + w + "</b><i x=1>y</i>") + v.graphemes(intl[i % intl.length]).length;
  const toks = t.split(/\s+/); s += "|" + removeStopwords(toks, i % 3 == 0 ? eng : i % 3 == 1 ? [...eng, ...deu] : fra).length;
  const cmd = "run --name=" + word() + " 'single " + word() + " $HOME' \"double $USER \\\"q\\\" " + word() + "\" a\\ b | grep " + word() + " > out.txt && echo ${VAR:-" + word() + "} *.js # tail", parsed = shParse(cmd, { HOME: "/home/x", USER: word(), VAR: "" }); s += "|" + parsed.length + ":" + parsed.map((p: any) => typeof p == "string" ? p : p.op || p.comment || p.pattern).join("^") + ":" + shQuote(["a b", "c'd", "$x", word(), "é!"]);
  h = hash(h, s);
}
console.log("links", links, "clusters", clusters, "hash", h);

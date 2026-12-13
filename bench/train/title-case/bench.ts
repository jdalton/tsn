// accounting + escape-html + striptags + blueimp-md5 + hash-sum + murmurhash-js + title-case + haversine: money
// formatting and parsing, HTML escaping and tag stripping, MD5 / HMAC-MD5, object hashing, MurmurHash 2 and 3,
// title casing, and great-circle distance, over generated inputs.
import accountingNs from "accounting";
import escapeHtmlNs from "escape-html";
import striptagsNs from "striptags";
import md5Ns from "blueimp-md5";
import hashSumNs from "hash-sum";
import murmurNs from "murmurhash-js";
import { titleCase } from "title-case";
import haversineNs from "haversine";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const fn = (m: any) => typeof m == "function" ? m : m.default, accounting: any = (accountingNs as any).formatMoney ? accountingNs : (accountingNs as any).default, escapeHtml = fn(escapeHtmlNs), striptags = fn(striptagsNs), md5 = fn(md5Ns), hashSum = fn(hashSumNs), murmur: any = (murmurNs as any).murmur3 ? murmurNs : (murmurNs as any).default, haversine = fn(haversineNs);
let h = 287, acc = 0;
for (let i = 0; i < 14000; i++) {
  const n = (rnd(2) ? 1 : -1) * rnd(1e9) / 1000, text = word() + " <b class=\"" + word() + "\">" + word() + " & " + word() + "</b> <a href='/" + word() + "?a=1&b=2'>" + word() + "</a><br/>" + (i % 7 == 0 ? "<script>alert('" + word() + "')</script>" : "") + " 3 < 4 > 2 <!-- " + word() + " -->";
  let s = accounting.formatMoney(n) + ":" + accounting.formatMoney(n, { symbol: "€", precision: i % 4, thousand: ".", decimal: ",", format: { pos: "%v %s", neg: "(%v) %s", zero: "-- %s" } }) + ":" + accounting.formatNumber(n, i % 5, " ") + ":" + accounting.unformat("$ " + accounting.formatNumber(n, 2)) + ":" + accounting.toFixed(n / 7, 3) + ":" + accounting.formatColumn([n, n / 3, -n * 2], "£ ").join("|").length;
  s += "|" + escapeHtml(text).length + ":" + striptags(text) + ":" + striptags(text, ["b", "a"]).length + ":" + striptags(text, [], "\n").length;
  s += "|" + md5(text) + ":" + md5(text, word()).slice(0, 8) + ":" + md5(text, "k", true).length + ":" + hashSum({ a: n, b: [text.length, { c: word() }], d: null, e: undefined, f: i % 2 == 0 }) + ":" + hashSum(text) + ":" + murmur.murmur3(text, i) + ":" + murmur.murmur2(text, i) + ":" + murmur(text);
  s += "|" + titleCase(word() + " of the " + word() + " and a " + word() + "-" + word() + ": an " + word() + " in iOS v" + rnd(9) + ".0 at example.com") + ":" + haversine({ latitude: rnd(18000) / 100 - 90, longitude: rnd(36000) / 100 - 180 }, { latitude: rnd(18000) / 100 - 90, longitude: rnd(36000) / 100 - 180 }, { unit: ["km", "mile", "meter", "nmi"][i % 4] }).toFixed(4);
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);

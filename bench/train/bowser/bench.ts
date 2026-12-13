// bowser + match-sorter: detect browser, engine, OS and platform from generated user-agent strings and test version ranges;
// rank generated records against search terms with match-sorter (keys, thresholds, diacritics).
import BowserNs from "bowser";
import { matchSorter, rankings } from "match-sorter";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Bowser: any = (BowserNs as any).default ?? BowserNs;
const uas = [() => "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + (90 + rnd(40)) + ".0." + rnd(5000) + "." + rnd(200) + " Safari/537.36" + (rnd(3) == 0 ? " Edg/" + (90 + rnd(40)) + ".0.1000." + rnd(99) : rnd(4) == 0 ? " OPR/" + (70 + rnd(30)) + ".0.0.0" : ""), () => "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_" + rnd(8) + ") AppleWebKit/605.1.15 (KHTML, like Gecko) Version/" + (13 + rnd(5)) + "." + rnd(6) + " Safari/605.1.15", () => "Mozilla/5.0 (X11; Linux x86_64; rv:" + (80 + rnd(50)) + ".0) Gecko/20100101 Firefox/" + (80 + rnd(50)) + ".0", () => "Mozilla/5.0 (iPhone; CPU iPhone OS " + (13 + rnd(5)) + "_" + rnd(7) + " like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) " + (rnd(2) ? "Version/" + (13 + rnd(5)) + ".0 Mobile/15E148 Safari/604.1" : "CriOS/" + (90 + rnd(30)) + ".0.4472.80 Mobile/15E148 Safari/604.1"), () => "Mozilla/5.0 (Linux; Android " + (8 + rnd(7)) + "; " + ["SM-G991B", "Pixel 6", "Redmi Note 9"][rnd(3)] + ") AppleWebKit/537.36 (KHTML, like Gecko) " + (rnd(3) == 0 ? "SamsungBrowser/" + (12 + rnd(10)) + ".0 " : "") + "Chrome/" + (90 + rnd(40)) + ".0.0.0 Mobile Safari/537.36", () => "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", () => "Mozilla/5.0 (Windows NT 6.1; Trident/7.0; rv:11.0) like Gecko", () => "Mozilla/5.0 (iPad; CPU OS 1" + rnd(7) + "_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/" + (30 + rnd(90)) + ".0 Mobile/15E148 Safari/605.1.15", () => "curl/7." + rnd(90) + ".0"];
const people: { name: string; email: string; tags: string[]; city: string }[] = []; const cities = ["Zürich", "São Paulo", "Kraków", "Málaga", "Tromsø", "Reykjavík", "Berlin", "Lyon"];
for (let i = 0; i < 1500; i++) people.push({ name: word() + " " + word() + (i % 9 == 0 ? "sson" : ""), email: word() + i + "@" + word() + ".com", tags: [word(), word()], city: cities[rnd(cities.length)] });
let h = 200, acc = 0;
for (let i = 0; i < 4000; i++) {
  const ua = uas[rnd(uas.length)](), p = Bowser.getParser(ua), r = p.getResult();
  let s = (r.browser.name ?? "?") + "/" + (r.browser.version ?? "") + "|" + (r.os.name ?? "") + " " + (r.os.version ?? "") + (r.os.versionName ?? "") + "|" + (r.platform.type ?? "") + (r.platform.vendor ?? "") + "|" + (r.engine.name ?? "") + "|" + p.satisfies({ windows: { chrome: ">100" }, macos: { safari: ">=15" }, mobile: { safari: ">=14.1", "android browser": ">3.10" }, firefox: "~100.0", edge: ">95" }) + "|" + p.is("mobile") + p.isBrowser("chrome", true) + p.isOS("iOS") + p.isEngine("blink") + p.compareVersion(">90") + p.getBrowserName(true);
  acc += s.length; h = hash(h, s);
  if (i % 60 == 0) { const q = [word().slice(0, 3), "zur", "sao p", word() + " " + word().slice(0, 2), "sson", "e" + rnd(9)][rnd(6)], a = matchSorter(people, q, { keys: ["name", "city", { key: "email", threshold: rankings.STARTS_WITH }, { key: "tags", maxRanking: rankings.CONTAINS }] }), b = matchSorter(people, q, { keys: ["city"], keepDiacritics: true, threshold: rankings.WORD_STARTS_WITH }), c = matchSorter(people.slice(0, 300).map(x => x.name), q, { threshold: rankings.ACRONYM, sorter: items => items.reverse() }); acc += a.length + b.length + c.length; h = hash(h, q + ":" + a.slice(0, 4).map(x => x.email).join() + ":" + b.length + ":" + (c[0] ?? "")); }
}
console.log("acc", acc, "hash", h);

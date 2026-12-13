// ua-parser-js: parse generated User-Agent strings (desktop and mobile browsers, in-app browsers, bots, consoles, TVs, CLI
// tools) into browser / engine / OS / device / CPU, and tally the results.
import { UAParser } from "ua-parser-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function v(n: number): string { return (1 + rnd(n)) + "." + rnd(10) + "." + rnd(5000) + "." + rnd(200); }
function ua(): string {
  switch (rnd(16)) {
    case 0: return "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + v(130) + " Safari/537.36";
    case 1: return "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_" + rnd(8) + ") AppleWebKit/605.1.15 (KHTML, like Gecko) Version/" + (12 + rnd(6)) + "." + rnd(6) + " Safari/605.1.15";
    case 2: return "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:" + (80 + rnd(50)) + ".0) Gecko/20100101 Firefox/" + (80 + rnd(50)) + ".0";
    case 3: return "Mozilla/5.0 (iPhone; CPU iPhone OS " + (12 + rnd(6)) + "_" + rnd(6) + " like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/" + (12 + rnd(6)) + ".0 Mobile/15E148 Safari/604.1";
    case 4: return "Mozilla/5.0 (Linux; Android " + (8 + rnd(7)) + "; SM-G99" + rnd(10) + "B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + v(130) + " Mobile Safari/537.36";
    case 5: return "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + v(130) + " Safari/537.36 Edg/" + v(130);
    case 6: return "Mozilla/5.0 (Linux; Android 13; Pixel " + (4 + rnd(5)) + ") AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + v(130) + " Mobile Safari/537.36 OPR/" + v(80);
    case 7: return "Mozilla/5.0 (iPad; CPU OS 16_" + rnd(6) + " like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/" + v(130) + " Mobile/15E148 Safari/604.1";
    case 8: return "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
    case 9: return "Mozilla/5.0 (Windows NT 6.1; WOW64; Trident/7.0; rv:11.0) like Gecko";
    case 10: return "Mozilla/5.0 (PlayStation; PlayStation 5/" + rnd(9) + ".00) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.4 Safari/605.1.15";
    case 11: return "Mozilla/5.0 (SMART-TV; Linux; Tizen " + (4 + rnd(4)) + ".0) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/" + (2 + rnd(5)) + ".0 Chrome/" + v(100) + " TV Safari/537.36";
    case 12: return "curl/" + (7 + rnd(2)) + "." + rnd(90) + ".0";
    case 13: return "Mozilla/5.0 (Linux; Android 12; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/" + v(120) + " Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/" + v(400) + ";]";
    case 14: return "Mozilla/5.0 (X11; CrOS aarch64 " + rnd(15000) + ".0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/" + v(120) + " Safari/537.36";
    default: return word() + "/" + rnd(9) + "." + rnd(9) + " (" + word() + "; " + word() + ")";
  }
}
let h = 76, known = 0;
const tally = new Map<string, number>();
const p = new UAParser();
for (let i = 0; i < 8000; i++) {
  const s = ua();
  const r = i % 2 == 0 ? UAParser(s) : p.setUA(s).getResult();
  const key = (r.browser.name ?? "?") + "/" + (r.os.name ?? "?") + "/" + (r.device.type ?? "desktop") + "/" + (r.engine.name ?? "?");
  tally.set(key, (tally.get(key) ?? 0) + 1); if (r.browser.name) known++;
  if (i % 8 == 0) h = hash(h, key + (r.browser.version ?? "") + (r.browser.major ?? "") + (r.os.version ?? "") + (r.device.vendor ?? "") + (r.device.model ?? "") + (r.cpu.architecture ?? "") + (r.engine.version ?? ""));
}
console.log("known", known, "kinds", tally.size, "hash", h);
for (const k of [...tally.keys()].sort()) console.log(k, tally.get(k));

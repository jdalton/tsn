// chance: a seeded generator producing people, addresses, text, numbers, dates, identifiers, colours, dice, weighted picks
// and shuffles (its own Mersenne Twister, so the stream is reproducible).
import Chance from "chance";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const c = new Chance(20240229), c2 = new Chance("string seed", 7);
let h = 87, bytes = 0, acc = 0;
for (let i = 0; i < 30000; i++) {
  let s: string;
  switch (i % 12) {
    case 0: s = c.name({ middle: true, prefix: i % 24 == 0 }) + "|" + c.email({ domain: "example.com" }) + "|" + c.age({ type: "adult" }) + "|" + c.gender(); break;
    case 1: s = c.address() + ", " + c.city() + " " + c.state({ full: true }) + " " + c.zip({ plusfour: true }) + " " + c.country({ full: true }); break;
    case 2: s = c.sentence({ words: 3 + rnd(12) }) + c.paragraph({ sentences: 2 }) + c.word({ syllables: 3 }); break;
    case 3: s = c.integer({ min: -1000, max: 1000 }) + "|" + c.floating({ min: 0, max: 100, fixed: 4 }) + "|" + c.natural({ max: 99999 }) + "|" + c.prime({ min: 1, max: 5000 }) + "|" + c.bool({ likelihood: 30 }); break;
    case 4: s = c.guid() + c.hash({ length: 24 }) + c.string({ length: 12, pool: "abcdef0123" }) + c.hex({ min: 0, max: 65535 }); break;
    case 5: s = c.ip() + " " + c.ipv6() + " " + c.url({ domain: "www.example.org" }) + " " + c.domain() + " " + c.twitter() + c.hashtag(); break;
    case 6: s = c.color({ format: "hex" }) + c.color({ format: "rgb" }) + c.color({ format: "name" }) + c.coordinates({ fixed: 3 }) + c.altitude(); break;
    case 7: s = c.phone({ country: "us", formatted: true }) + c.cc({ type: "Visa" }) + c.dollar({ max: 5000 }) + c.ssn() + c.cc_type(); break;
    case 8: s = c.weighted(["a", "b", "c", "d"], [1, 2, 3, 94]) + c.pickone(words) + c.pickset(words, 4).join(",") + c.shuffle([1, 2, 3, 4, 5, 6, 7, 8]).join("") + c.unique(c.state, 5).join(""); break;
    case 9: s = c.d20() + "/" + c.rpg("3d10", { sum: true }) + "/" + c.d100() + "/" + c.n(c.d6, 6).join("") + c.normal({ mean: 100, dev: 15 }).toFixed(6) + c.coin(); break;
    case 10: s = c.year({ min: 1900, max: 2100 }) + "-" + c.month({ raw: true }).short_name + "-" + c.hour({ twentyfour: true }) + ":" + c.minute() + " " + c.weekday({}) + c.timezone().abbr + c.ampm(); break;
    default: s = c2.animal({ type: "ocean" }) + c2.company() + c2.profession({ rank: true }) + c2.syllable() + c2.character({ alpha: true, casing: "upper" }) + c2.capitalize(c2.last({ nationality: "it" })) + c2.pad(c2.natural({ max: 999 }), 6) + c2.letter();
  }
  bytes += s.length; h = hash(h, s); acc += s.charCodeAt(s.length - 1);
}
console.log("bytes", bytes, "acc", acc, "hash", h, c.seed, c.mersenne_twister ? "mt" : "-");

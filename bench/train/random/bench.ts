// pure-rand + random-js: seeded generators (xorshift128+, xoroshiro128+, mersenne, congruential; MT19937 engines) driving
// uniform ints / big ranges / floats, dice, shuffles, samples, picks, strings and reals; jumps, clones and pure variants.
import { xorshift128plus } from "pure-rand/generator/xorshift128plus";
import { xoroshiro128plus } from "pure-rand/generator/xoroshiro128plus";
import { mersenne } from "pure-rand/generator/mersenne";
import { congruential32 } from "pure-rand/generator/congruential32";
import { uniformInt } from "pure-rand/distribution/uniformInt";
import { uniformBigInt } from "pure-rand/distribution/uniformBigInt";
import { uniformFloat64 } from "pure-rand/distribution/uniformFloat64";
import { skipN } from "pure-rand/utils/skipN";
import { generateN } from "pure-rand/utils/generateN";
import { purify } from "pure-rand/utils/purify";
import { MersenneTwister19937, Random, integer, real, bool, die, shuffle, sample, pick, string as rstring, hex, uuid4 } from "random-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 126, acc = 0;
const gens: any[] = [xorshift128plus(42), xoroshiro128plus(7), mersenne(123), congruential32(99)];
const pureInt = purify(uniformInt);
for (let g = 0; g < gens.length; g++) {
  let rng = gens[g];
  for (let i = 0; i < 600000; i++) { acc += uniformInt(rng, -1000, 1000); if (i % 60000 == 0) { const big = uniformBigInt(rng, BigInt(0), BigInt(1) << BigInt(80)), wide = uniformInt(rng, -(2 ** 40), 2 ** 45), fl = uniformFloat64(rng); h = hash(h, big.toString(36) + ":" + wide + ":" + fl.toFixed(12)); } }
  const m = rng.clone(); let s = 0; for (let i = 0; i < 600000; i++) s = (s + uniformInt(m, 0, 99)) | 0; acc += s;
  if (m.jump) { m.jump(); h = hash(h, "j" + uniformInt(m, 0, 1e9)); }
  skipN(m, 50); const [v, next] = pureInt(rng, 0, 1000000), [v2] = pureInt(rng, 0, 1000000); h = hash(h, "s" + m.next() + ":" + v + ":" + (v === v2) + ":" + uniformInt(next, 0, 9) + ":" + generateN(rng, 4).join(",") + ":" + JSON.stringify(rng.getState ? rng.getState().slice(0, 4) : []));
}
const engine = MersenneTwister19937.seedWithArray([0x12345678, 0x90abcdef]), r = new Random(MersenneTwister19937.seed(4242));
const d20 = die(20), pct = real(0, 100, false), coin = bool(1, 3), small = integer(-5, 5);
const deck: number[] = []; for (let i = 0; i < 52; i++) deck.push(i);
for (let i = 0; i < 200000; i++) {
  acc += d20(engine) + small(engine) + (coin(engine) ? 1 : 0) + Math.floor(pct(engine)) + r.integer(1, 6) + (r.bool(0.3) ? 2 : 0) + Math.floor(r.real(0, 10));
  if (i % 1000 == 0) { const sh = shuffle(engine, deck.slice()), sm = sample(engine, deck, 5), pk = pick(engine, words); h = hash(h, sh.slice(0, 8).join(",") + "|" + sm.join(",") + "|" + pk + "|" + rstring()(engine, 12) + "|" + hex(true)(engine, 8) + "|" + uuid4(engine) + "|" + r.dice(6, 3).join("") + r.string(6, "abc") + r.sample([1, 2, 3, 4, 5, 6], 2).join("") + r.int32() + ":" + r.uint53() % 1000); }
}
engine.discard(1000); const again = MersenneTwister19937.seed(1); 
console.log("acc", acc, "hash", h, engine.next(), engine.getUseCount(), again.next());

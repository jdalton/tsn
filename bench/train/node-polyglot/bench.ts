// purify-ts + true-myth + myzod + node-polyglot + fuzzyset: Maybe / Either / Result chains and codecs, schema parsing
// with error collection, phrase interpolation with plural forms for several locales, and fuzzy string-set lookup.
import { Maybe, Just, Nothing, Either, Left, Right, Codec, string as pString, number as pNumber, array as pArray, optional as pOptional, List, Tuple, NonEmptyList } from "purify-ts";
import * as trueMyth from "true-myth";
import myzodNs from "myzod";
import PolyglotNs from "node-polyglot";
import FuzzySetNs from "fuzzyset";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const TM: any = (trueMyth as any).Result ? trueMyth : (trueMyth as any).default, { Result, Maybe: TMaybe } = TM, mz: any = (myzodNs as any).object ? myzodNs : (myzodNs as any).default, Polyglot: any = typeof PolyglotNs == "function" ? PolyglotNs : (PolyglotNs as any).default, FuzzySet: any = typeof FuzzySetNs == "function" ? FuzzySetNs : (FuzzySetNs as any).default;
const User = Codec.interface({ name: pString, age: pNumber, tags: pArray(pString), nick: pOptional(pString) }), schema = mz.object({ name: mz.string().min(2).max(12), age: mz.number().min(0).max(120), tags: mz.array(mz.string()).max(4), role: mz.literals("admin", "user", "guest").optional(), address: mz.object({ zip: mz.string().pattern(/^\d{5}$/) }).optional() }, { allowUnknown: true });
const phrases: any = { en: { hello: "Hello, %{name}!", items: "%{smart_count} item |||| %{smart_count} items", nested: { deep: "%{a} and %{b}" } }, fr: { hello: "Bonjour, %{name} !", items: "%{smart_count} article |||| %{smart_count} articles", nested: { deep: "%{a} et %{b}" } }, ru: { hello: "Привет, %{name}!", items: "%{smart_count} машина |||| %{smart_count} машины |||| %{smart_count} машин", nested: { deep: "%{a} и %{b}" } }, ar: { hello: "%{name}", items: "zero |||| one |||| two |||| few %{smart_count} |||| many %{smart_count} |||| other %{smart_count}", nested: { deep: "%{a} %{b}" } } }, polys = Object.keys(phrases).map(l => new Polyglot({ locale: l, phrases: phrases[l] }));
const fs = FuzzySet(["Mississippi", "Michigan", "Minnesota", "Missouri", "Montana", "Massachusetts", "Maryland", "Maine", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota"], true, 2, 3), names = ["Missisipi", "Mishigan", "Minesota", "Misouri", "Montanna", "Masachusets", "Marylnd", "Main", "Nebrasca", "Nevda", "New Hamshire", "Nu Jersey", "New Mexco", "Newyork", "N Carolina", "North Dakotah", "Zzyzx"];
let h = 305, acc = 0;
for (let i = 0; i < 30000; i++) {
  const raw: any = { name: i % 9 == 0 ? "x" : word(), age: i % 7 == 0 ? "old" : rnd(130), tags: Array.from({ length: rnd(6) }, word), ...(i % 3 ? { nick: word() } : {}), ...(i % 4 == 0 ? { role: ["admin", "user", "root"][rnd(3)] } : {}), ...(i % 5 == 0 ? { address: { zip: String(rnd(120000)) } } : {}) };
  const dec = User.decode(raw), m = Maybe.fromNullable(raw.nick).map((s: string) => s.toUpperCase()).filter((s: string) => s.length > 3).alt(Just("anon")).chain((s: string) => s.startsWith("A") ? Nothing : Just(s + "!")), e = Either.encase(() => { if (raw.age > 100) throw new Error("too old"); return raw.age; }).map((a: any) => a + 1).mapLeft((x: Error) => x.message).chain((a: any) => typeof a == "number" ? Right(a * 2) : Left("nan"));
  let s = dec.caseOf({ Left: (err: string) => "L" + err.slice(0, 40), Right: (u: any) => "R" + u.name + u.tags.length }) + ":" + m.orDefault("none") + ":" + e.caseOf({ Left: (l: string) => "l" + l, Right: (r: number) => "r" + r }) + ":" + Maybe.catMaybes([m, Just("k"), Nothing]).length + ":" + Either.rights([e, Right(1), Left("z")]).length + ":" + List.head(raw.tags).orDefault("-") + ":" + Tuple(raw.name, i).swap().fst() + ":" + NonEmptyList.fromArray(raw.tags).map((l: any) => l.length).orDefault(0);
  const r = TM.result.tryOr("bad", () => JSON.parse(i % 6 ? JSON.stringify(raw) : "{oops")).map((o: any) => o.name).andThen((n: string) => n.length > 1 ? Result.ok(n) : Result.err("short")), tm = TMaybe.of(raw.role).map((x: string) => x.length).unwrapOr(-1); s += "|" + r.match({ Ok: (v: string) => "ok " + v, Err: (x: string) => "err " + x }) + ":" + tm + ":" + r.isOk + ":" + r.mapErr((x: string) => x.length).toString();
  const parsed = schema.try(raw); s += "|" + (parsed instanceof mz.ValidationError ? "E" + parsed.message.slice(0, 60) + ":" + (parsed.path ? parsed.path.join(".") : "") : "V" + Object.keys(parsed).length);
  const p = polys[i % polys.length]; s += "|" + p.t("hello", { name: raw.name }) + ":" + p.t("items", { smart_count: i % 23 }) + ":" + p.t("items", i % 4) + ":" + p.t("nested.deep", { a: word(), b: i }) + ":" + p.t("missing.key", { _: "fallback %{x}", x: i }) + ":" + p.has("hello");
  if (i % 4 == 0) { const q = names[rnd(names.length)] + (i % 8 ? "" : word()[0]), got = fs.get(q, null, 0.4); s += "|" + q + ">" + (got ? got.slice(0, 2).map((g: any) => g[1] + "/" + g[0].toFixed(4)).join(",") : "none"); }
  acc += s.length; h = hash(h, s);
}
console.log("acc", acc, "hash", h);

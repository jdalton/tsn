// json-rules-engine + dataloader + neverthrow: a rules engine evaluating generated facts against nested all / any
// conditions with computed facts and priorities; batched and cached key loading; and Result chains.
import { Engine } from "json-rules-engine";
import DataLoaderNs from "dataloader";
import { ok, err, Result, ResultAsync } from "neverthrow";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const DataLoader: any = (DataLoaderNs as any).default ?? DataLoaderNs;
const engine = new Engine([], { allowUndefinedFacts: true });
const ops = ["equal", "notEqual", "lessThan", "greaterThanInclusive", "in", "contains"], fields = ["age", "score", "country", "tags", "plan"];
function cond(d: number): any { if (d > 1 || rnd(3) == 0) { const f = fields[rnd(5)]; return f == "tags" ? { fact: "tags", operator: rnd(2) ? "contains" : "doesNotContain", value: word() } : f == "country" || f == "plan" ? { fact: f, operator: rnd(2) ? "in" : "notIn", value: [word(), word(), "de", "pro"] } : { fact: f, operator: ["lessThan", "greaterThanInclusive", "equal", "notEqual"][rnd(4)], value: rnd(100) }; } return { [rnd(2) ? "all" : "any"]: Array.from({ length: 2 + rnd(3) }, () => cond(d + 1)) }; }
for (let i = 0; i < 40; i++) engine.addRule({ name: "r" + i, priority: 1 + rnd(10), conditions: i % 7 == 0 ? { all: [{ fact: "account", path: "$.balance", operator: "greaterThanInclusive", value: rnd(1000) }, { not: cond(1) }] } : ((c: any) => c.all || c.any ? c : { all: [c] })(cond(0)), event: { type: "e" + (i % 6), params: { n: i, w: word() } } });
engine.addOperator("startsWithLetter", (a: any, b: any) => typeof a == "string" && a[0] == b); engine.addRule({ name: "custom", conditions: { all: [{ fact: "country", operator: "startsWithLetter", value: "d" }] }, event: { type: "custom" } });
engine.addFact("account", async (params: any, almanac: any) => { const age = await almanac.factValue("age"); return { balance: age * 13 % 1000 }; });
const calls: number[] = [], loader = new DataLoader(async (keys: readonly number[]) => { calls.push(keys.length); return keys.map(k => k % 13 == 0 ? new Error("missing " + k) : { id: k, name: "u" + k }); }, { maxBatchSize: 25 });
const parse = (s: string): Result<number, string> => /^-?\d+$/.test(s) ? ok(+s) : err("nan:" + s), half = (n: number): Result<number, string> => n % 2 ? err("odd:" + n) : ok(n / 2);
let h = 265, fired = 0, loaded = 0;
for (let i = 0; i < 700; i++) {
  const facts = { age: rnd(100), score: rnd(100), country: rnd(3) ? word() : "de", tags: [word(), word()], plan: ["free", "pro", "team"][rnd(3)] }, res = await engine.run(facts); fired += res.events.length;
  const users = await Promise.all(Array.from({ length: 30 }, () => loader.load(rnd(200)).then((u: any) => u.name, (e: Error) => e.message))); loaded += users.length; if (i % 50 == 0) loader.clearAll(); if (i % 9 == 0) loader.prime(1000 + i, { id: 0, name: "primed" });
  const r1 = parse(String(rnd(400))).andThen(half).map(n => n + 1).mapErr(e => e.toUpperCase()), r2 = Result.combine([parse("4"), parse(word()), half(rnd(9))]), r3 = await ResultAsync.fromPromise(Promise.resolve(rnd(50)), () => "x").andThen(n => half(n)).orElse(e => ok(e.length)).map(n => n * 2), r4 = Result.fromThrowable(JSON.parse, () => "bad json")(rnd(2) ? "{\"a\":1}" : "{a");
  h = hash(h, res.events.map((e: any) => e.type + e.params?.n).join(",") + "|" + res.failureEvents.length + "|" + users.slice(0, 5).join(",") + "|" + r1.match(v => "ok" + v, e => e) + "|" + (r2.isErr() ? r2.error : r2.value.join("+")) + "|" + r3.unwrapOr(-1) + "|" + r4.isOk() + r1.unwrapOr(0));
}
console.log("fired", fired, "loaded", loaded, "batches", calls.length, "hash", h);

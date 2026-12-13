// jmespath + json-logic-js + jsonpath-plus: query generated documents with JMESPath expressions (projections, filters,
// functions, multiselect), evaluate JsonLogic rules, and run JSONPath queries (recursive descent, filters, slices, unions).
import jmespath from "jmespath";
import jsonLogic from "json-logic-js";
import { JSONPath } from "jsonpath-plus";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function doc(i: number): any { const people: any[] = []; const n = 5 + rnd(25); for (let k = 0; k < n; k++) people.push({ id: i * 100 + k, name: word() + rnd(99), age: 15 + rnd(70), tags: [word(), word(), word()].slice(rnd(4)), address: { city: word(), zip: String(10000 + rnd(89999)) }, scores: [rnd(100), rnd(100), rnd(100)], active: rnd(3) != 0, manager: rnd(5) == 0 ? null : { name: word(), level: rnd(5) } }); return { people, meta: { page: i, total: n, flags: { beta: rnd(2) == 0, tier: ["free", "pro", "team"][rnd(3)] } }, store: { book: [{ category: "fiction", price: rnd(3000) / 100, title: word() }, { category: "ref", price: rnd(3000) / 100, title: word(), isbn: "0-" + rnd(999) }], bicycle: { color: word(), price: rnd(50000) / 100 } } }; }
const jm = ["people[?age > `40`].name", "people[*].address.city | sort(@) | [0:5]", "length(people[?active])", "people[?manager.level >= `3`].{n: name, m: manager.name}", "max_by(people, &age).name", "sort_by(people, &age)[-3:].id", "people[].tags[] | length(@)", "sum(people[].scores[0])", "people[?contains(tags, 'alpha')].id", "join(',', people[?age < `25`].name)", "meta.flags.tier == 'pro' && meta.flags.beta", "people[0].[name, age, address.zip]", "avg(people[].age) > `45` || length(people) > `20`", "keys(meta.flags) | reverse(@)", "people[?starts_with(name, 'a') || ends_with(address.zip, '7')] | [].id", "to_string(meta) | length(@)", "store.book[?price < `15`].title", "not_null(people[0].manager.name, 'none')", "people[*].scores[1:] | [][]| min(@)", "map(&to_number(address.zip), people) | [?@ > `50000`] | length(@)"];
const rules: any[] = [{ and: [{ ">": [{ var: "age" }, 30] }, { in: ["alpha", { var: "tags" }] }] }, { if: [{ "<": [{ var: "age" }, 18] }, "minor", { "<": [{ var: "age" }, 65] }, "adult", "senior"] }, { "+": [{ var: "scores.0" }, { "*": [{ var: "scores.1" }, 2] }, { "%": [{ var: "id" }, 7] }] }, { cat: [{ var: "name" }, "@", { var: "address.city" }, { substr: [{ var: "address.zip" }, 0, 2] }] }, { some: [{ var: "scores" }, { ">": [{ var: "" }, 90] }] }, { reduce: [{ var: "scores" }, { "+": [{ var: "current" }, { var: "accumulator" }] }, 0] }, { or: [{ "!": { var: "active" } }, { "==": [{ var: ["manager.level", 0] }, 4] }, { missing: ["manager.name"] }] }, { map: [{ filter: [{ var: "scores" }, { ">=": [{ var: "" }, 50] }] }, { "-": [{ var: "" }, 50] }] }, { "<=": [20, { var: "age" }, 40] }, { merge: [{ var: "tags" }, [{ max: [1, { var: "age" }] }, { min: [{ var: "scores" }] }]] }];
const jp = ["$.people[*].name", "$..price", "$.store.book[?(@.price < 15)].title", "$.people[?(@.age > 40 && @.active)].id", "$..tags[0]", "$.people[0:3].address.city", "$.people[-1:].scores[*]", "$..[?(@ && @.level >= 3)].name", "$.store..color", "$.people[0,2,4].id", "$.meta.flags.*", "$..book[?(@.isbn)].category", "$.people[?(@.tags.length > 2)].name", "$..scores[1]", "$.people.length", "$..*~"];
jsonLogic.add_operation("pct", (a: number, b: number) => Math.round((a / (b || 1)) * 100));
let h = 138, results = 0, truthy = 0;
for (let i = 0; i < 400; i++) {
  const d = doc(i);
  for (let k = 0; k < jm.length; k++) { const r = jmespath.search(d, jm[k]); if ((i + k) % 4 == 0) h = hash(h, JSON.stringify(r ?? null)); if (Array.isArray(r)) results += r.length; }
  for (const p of d.people) { for (let k = 0; k < rules.length; k++) { const r = jsonLogic.apply(rules[k], p); if (jsonLogic.truthy(r)) truthy++; if (p.id % 9 == k) h = hash(h, JSON.stringify(r)); } }
  h = hash(h, String(jsonLogic.apply({ pct: [{ var: "meta.total" }, 30] }, d)) + jsonLogic.uses_data(rules[i % rules.length]).join(","));
  for (let k = 0; k < jp.length; k++) { const r = JSONPath({ path: jp[k], json: d, eval: "safe", resultType: k % 5 == 0 ? "path" : "value", wrap: true }) as any[]; results += r.length; if ((i + k) % 4 == 0) h = hash(h, JSON.stringify(r).slice(0, 400)); }
  if (i % 40 == 0) { JSONPath({ path: "$..name", json: d, callback: (v: any, t: string, full: any) => { results += String(v).length + t.length + full.path.length; } }); h = hash(h, JSONPath.toPathArray("$.store.book[0]['title']").join("/") + JSONPath.toPointer(["$", "a", "b~/c", "0"])); }
}
console.log("results", results, "truthy", truthy, "hash", h);

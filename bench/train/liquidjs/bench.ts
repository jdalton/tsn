// liquidjs: parse templates once and render them synchronously over generated shop data: loops with limits / offsets / else,
// conditions, case, assign / capture, many filters (string, math, array, date with a fixed zone), and in-memory partials.
import { Liquid } from "liquidjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const engine = new Liquid({ templates: { "row": "<li class=\"{{ item.kind }}\">{{ item.name | capitalize }} x{{ item.qty }} = {{ item.price | times: item.qty | round: 2 }}{% if item.tags.size > 0 %} [{{ item.tags | sort | join: ', ' }}]{% endif %}</li>",
  "head": "<h1>{{ title | upcase | truncate: 20 }}</h1>" }, timezoneOffset: 0, cache: true, strictFilters: true } as any);
engine.registerFilter("money", (v: number) => "$" + v.toFixed(2));
const page = engine.parse(`{% render 'head', title: order.title %}
{% assign total = 0 %}{% assign big = order.items | where: "kind", "big" %}
<ul>{% for item in order.items limit: 12 %}{% render 'row', item: item %}{% assign line = item.price | times: item.qty %}{% assign total = total | plus: line %}
{% if forloop.first %}<!-- first -->{% elsif forloop.last %}<!-- last {{ forloop.index }}/{{ forloop.length }} -->{% endif %}{% else %}<li>empty</li>{% endfor %}</ul>
{% capture summary %}{{ order.items.size }} items, {{ big.size }} big, total {{ total | money }}{% endcapture %}
<p>{{ summary | escape }} — {{ order.note | strip_html | strip | default: "no note" | replace: "a", "@" }}</p>
{% case order.status %}{% when "paid" %}PAID{% when "open", "new" %}OPEN{% else %}?{% endcase %}
{% unless order.vip %}std{% else %}VIP {{ order.customer.name | split: " " | first | downcase | append: "!" }}{% endunless %}
{{ order.at | date: "%Y-%m-%d %H:%M %a %b" }} {{ order.items | map: "name" | uniq | reverse | slice: 0, 3 | join: "+" }} {{ order.items | map: "qty" | sum }}
{% for i in (1..order.stars) reversed %}*{% endfor %}{% tablerow t in order.customer.tags cols: 2 %}{{ t }}{% endtablerow %}
{{ order.customer | json }} {{ order.title | url_encode }} {{ order.id | modulo: 7 | at_least: 2 | divided_by: 3.0 }} {{ "x" | prepend: order.status | size }}
{% comment %} ignored {{ nope }} {% endcomment %}{% raw %}{{ raw }}{% endraw %}{% increment n %}{% increment n %}{% cycle "a", "b", "c" %}`);
function order(i: number): any { const items: any[] = []; const n = rnd(18); for (let k = 0; k < n; k++) items.push({ name: word(), qty: 1 + rnd(9), price: rnd(10000) / 100, kind: ["big", "small", "odd"][rnd(3)], tags: [word(), word(), word()].slice(rnd(4)) });
  return { id: i, title: word() + " & " + word() + " <" + i + ">", items, status: ["paid", "open", "new", "void"][rnd(4)], vip: rnd(3) == 0, note: rnd(2) ? " <b>" + word() + "</b> banana " : "", stars: rnd(6), at: new Date(Date.UTC(2020 + rnd(5), rnd(12), 1 + rnd(28), rnd(24), rnd(60))).toISOString(), customer: { name: word() + " " + word(), tags: [word(), word(), word()] } }; }
let h = 96, bytes = 0, errs = 0;
for (let i = 0; i < 4000; i++) { const out = engine.renderSync(page, { order: order(i) }) as string; bytes += out.length; h = hash(h, out);
  if (i % 50 == 0) { try { engine.parseAndRenderSync(["{% if %}", "{{ x | nofilter }}", "{% for %}{% endfor %}", "{% endif %}", "{{ 'a' | }"][i / 50 % 5], {}); } catch (e: any) { errs++; h = hash(h, e.name); } h = hash(h, engine.parseAndRenderSync("{{ a | plus: b }} {{ s | upcase }} {{ l | first }}", { a: i, b: 2, s: word(), l: [i] }) as string + engine.evalValueSync("a > 3 and s contains 'a'", { a: i, s: word() })); } }
console.log("bytes", bytes, "errors", errs, "hash", h);

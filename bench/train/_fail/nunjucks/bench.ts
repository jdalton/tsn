// nunjucks: render templates from an in-memory loader over generated data: inheritance (extends / block / super), includes,
// macros, loops with loop variables, conditions, filters (built-in and custom), set, autoescape and whitespace control.
import nunjucks from "nunjucks";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const files: any = {
  "base.njk": "<html><head><title>{% block title %}Shop{% endblock %}</title></head><body class=\"{{ theme | default('light') }}\">{% block body %}{% endblock %}<footer>{% block footer %}(c) {{ year }}{% endblock %}</footer></body></html>",
  "macros.njk": "{% macro price(v, cur='$') %}<span class=\"price\">{{ cur }}{{ v | round(2) }}</span>{% endmacro %}{% macro tag(t) -%} <i>#{{ t | lower | replace(' ', '-') }}</i> {%- endmacro %}",
  "row.njk": "<li{% if item.qty > 5 %} class=\"bulk\"{% endif %}>{{ loop.index }}/{{ loop.length }} {{ item.name | title }} x{{ item.qty }} {{ m.price(item.price * item.qty) }}{% for t in item.tags | sort %}{{ m.tag(t) }}{% endfor %}</li>",
  "page.njk": "{% extends 'base.njk' %}{% import 'macros.njk' as m %}{% block title %}{{ super() }} - {{ order.title | truncate(12) | upper }}{% endblock %}{% block body %}{% set total = 0 %}<ul>{% for item in order.items %}{% include 'row.njk' %}{% set total = total + item.price * item.qty %}{% else %}<li>empty</li>{% endfor %}</ul>" +
    "<p>{{ order.items | length }} items, total {{ m.price(total, '€') }} {{ order.note | striptags | trim | capitalize }}{{ order.html | safe }} {{ order.html }}</p>{% if order.vip and order.items | length > 3 %}VIP{% elif order.status in ['open', 'new'] %}OPEN{% else %}-{% endif %} " +
    "{{ order.items | groupby('kind') | dictsort | length }} {{ order.items | selectattr('big') | length }} {{ order.customer.tags | join(', ') | shout }} {{ order.id | string | int + 1 }} {{ order.title | urlencode }} {{ order.items | batch(3) | first | length }} {{ order.customer | dump }} {{ (order.id % 7) | abs }} {{ order.missing | default('n/a', true) }}" +
    "{% for k, v in order.customer %}[{{ k }}={{ v | string | length }}]{% endfor %}{% raw %}{{ raw }}{% endraw %}{# comment #}{% endblock %}",
};
const Loader = nunjucks.Loader.extend({ getSource(name: string) { return files[name] ? { src: files[name], path: name, noCache: false } : null; } });
const env = new nunjucks.Environment(new (Loader as any)(), { autoescape: true, throwOnUndefined: false, trimBlocks: false });
env.addFilter("shout", (s: string) => s.toUpperCase() + "!"); env.addGlobal("year", 2024);
function order(i: number): any { const items: any[] = []; const n = rnd(14); for (let k = 0; k < n; k++) items.push({ name: word() + " " + word(), qty: 1 + rnd(9), price: rnd(10000) / 100, kind: ["big", "small", "odd"][rnd(3)], big: rnd(2) == 0, tags: [word(), "Two Words", word()].slice(rnd(4)) });
  return { id: i, title: word() + " & " + word() + " <" + i + ">", items, status: ["paid", "open", "new", "void"][rnd(4)], vip: rnd(3) == 0, note: rnd(2) ? " <b>" + word() + "</b> banana " : "", html: "<em>" + word() + "</em>", customer: { name: word() + " " + word(), tags: [word(), word()] } }; }
let h = 108, bytes = 0, errs = 0;
for (let i = 0; i < 2500; i++) { const out = env.render("page.njk", { order: order(i), theme: i % 3 ? "dark" : undefined }); bytes += out.length; h = hash(h, out);
  if (i % 50 == 0) { try { env.renderString(["{% if %}", "{{ x | nofilter }}", "{% for %}{% endfor %}", "{% extends 'nope.njk' %}", "{{ 'a' | }"][i / 50 % 5], {}); } catch (e: any) { errs++; h = hash(h, String(e.name)); } h = hash(h, env.renderString("{{ a + b }} {{ s | upper }} {{ l | first }} {{ 7 // 2 }} {{ 2 ** 5 }} {{ 'x' if a > 3 else 'y' }}", { a: i, b: 2, s: word(), l: [i] })); } }
console.log("bytes", bytes, "errors", errs, "hash", h);

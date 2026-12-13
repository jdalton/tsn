// mustache: render templates (variables, escaping, sections over arrays, inverted sections, lambdas, partials, dotted names,
// custom delimiters) with generated view data; templates are parsed fresh and from the cache.
import Mustache from "mustache";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const page = "<h1>{{title}}</h1>\n{{#user}}<p>{{name}} &lt;{{{email}}}&gt; {{profile.city}} {{profile.geo.lat}}</p>{{/user}}\n" +
  "<ul>\n{{#items}}\n  <li class=\"{{#odd}}odd{{/odd}}{{^odd}}even{{/odd}}\">{{index}}: {{> row}}{{#tags}}<i>{{.}}</i>{{/tags}}{{^tags}}<i>none</i>{{/tags}}</li>\n{{/items}}\n</ul>\n" +
  "{{! a comment }}{{#shout}}total {{total}}{{/shout}}\n{{=<% %>=}}<% footer %> <%& raw %><%={{ }}=%>\n{{^missing}}fallback {{title}}{{/missing}}\n";
const row = "<b>{{label}}</b> = {{price}} {{#stock}}({{stock}} left){{/stock}}";
function view(n: number): any {
  const items: any[] = [];
  const k = 20 + rnd(30);
  let total = 0;
  for (let i = 0; i < k; i++) {
    const price = rnd(100000) / 100; total += price;
    const tags: string[] = []; const nt = rnd(4); for (let j = 0; j < nt; j++) tags.push(word());
    items.push({ index: i, odd: i % 2 == 1, label: word() + " <" + word() + ">", price: price.toFixed(2), stock: rnd(3) == 0 ? 0 : rnd(100), tags });
  }
  return { title: "Order " + n + " & \"more\"", user: { name: word(), email: word() + "@example.com", profile: { city: word(), geo: { lat: rnd(9000) / 100 } } }, items,
    total: total.toFixed(2), shout: function () { return function (text: string, render: (s: string) => string) { return render(text).toUpperCase(); }; }, footer: "page " + n, raw: "<hr/>" };
}
let h = 2, bytes = 0, toks = 0;
for (let i = 0; i < 6000; i++) {
  if (i % 100 == 0) { Mustache.clearCache(); toks += Mustache.parse(page).length + Mustache.parse(row + "{{x" + i + "}}").length; }
  const out = Mustache.render(page, view(i), { row });
  bytes += out.length; h = hash(h, out);
  const small = Mustache.render("{{a}}-{{b.c}}-{{#d}}{{.}},{{/d}}" + (i % 50), { a: i, b: { c: word() }, d: [1, 2, 3, i] });
  h = hash(h, small);
}
console.log("bytes", bytes, "toks", toks, "hash", h);

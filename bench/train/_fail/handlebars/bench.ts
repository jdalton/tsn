// handlebars: compile templates (blocks, each / if / unless / with, helpers with hash arguments, partials, block params,
// escaping, @data variables) and render generated views; templates are also precompiled / parsed to their AST.
import Handlebars from "handlebars";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const hb = Handlebars.create();
hb.registerHelper("money", (v: number, opts: any) => (opts.hash.cur ?? "$") + v.toFixed(opts.hash.digits ?? 2));
hb.registerHelper("upper", (s: string) => String(s).toUpperCase());
hb.registerHelper("eq", (a: any, b: any) => a === b);
hb.registerHelper("repeat", function (this: any, n: number, opts: any) { let s = ""; for (let i = 0; i < n; i++) s += opts.fn(this, { data: { index: i } }); return s; });
hb.registerHelper("link", (text: string, url: string) => new hb.SafeString("<a href=\"" + hb.escapeExpression(url) + "\">" + hb.escapeExpression(text) + "</a>"));
hb.registerPartial("row", "<td>{{@index}}</td><td>{{upper sku}}</td><td>{{money price cur=../currency}}</td>{{#if tags}}<td>{{#each tags}}{{this}}{{#unless @last}}, {{/unless}}{{/each}}</td>{{else}}<td>-</td>{{/if}}");
const page = hb.compile("<h1>{{title}} &amp; {{{rawTitle}}}</h1>\n{{#with customer}}<p>{{name}} ({{address.city}}, {{address.zip}}) {{link name url}}</p>{{/with}}\n<table>\n{{#each items as |item idx|}}<tr class=\"{{#if (eq item.kind 'gift')}}gift{{else}}std{{/if}}\">{{> row item}}<td>{{idx}}/{{@root.items.length}}</td></tr>\n{{else}}<tr><td>empty</td></tr>\n{{/each}}</table>\n" +
  "{{#each totals}}{{@key}}={{money this digits=1}} {{/each}}\n{{#repeat stars}}*{{@index}}{{/repeat}} {{! comment }}{{lookup codes region}} {{#unless paid}}UNPAID{{/unless}}\n");
function view(i: number): any {
  const items: any[] = []; const n = i % 13 == 0 ? 0 : 5 + rnd(25);
  for (let k = 0; k < n; k++) { const tags: string[] = []; const t = rnd(4); for (let j = 0; j < t; j++) tags.push(word()); items.push({ sku: word() + "-" + rnd(100), price: rnd(100000) / 100, kind: rnd(5) == 0 ? "gift" : "std", tags }); }
  return { title: "Invoice <" + i + ">", rawTitle: "<b>" + word() + "</b>", currency: i % 2 == 0 ? "€" : "$", customer: { name: word() + " & co", url: "/c?id=" + i + "&x=\"y\"", address: { city: word(), zip: 10000 + rnd(80000) } }, items,
    totals: { net: rnd(100000) / 7, tax: rnd(10000) / 7, gross: rnd(100000) / 3 }, stars: i % 6, region: ["eu", "us"][i % 2], codes: { eu: "E-" + i, us: "U-" + i }, paid: i % 3 != 0 };
}
let h = 37, bytes = 0, specs = 0;
for (let i = 0; i < 7000; i++) {
  const out = page(view(i)); bytes += out.length; h = hash(h, out);
  if (i % 250 == 0) {
    const src = "{{#each list}}<li>{{upper name}} {{money ../v" + i + "}}</li>{{/each}}{{> row first}}";
    specs += String(hb.precompile(src)).length > 100 ? 1 : 0; specs += hb.parse(src).body.length;
    h = hash(h, hb.compile(src, { noEscape: i % 500 == 0 })({ list: [{ name: "a<" }, { name: word() }], first: { sku: "x", price: 1 }, ["v" + i]: i }));
  }
}
let errs = 0;
for (const bad of ["{{#if x}}open", "{{> missing}}", "{{nohelper 1 2}}", "{{/each}}"]) { try { hb.compile(bad, { strict: true })({}); } catch (e: any) { errs++; h = hash(h, String(e.message).split("\n")[0]); } }
console.log("bytes", bytes, "specs", specs, "errs", errs, "hash", h);

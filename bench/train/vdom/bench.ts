// virtual-dom + mithril + mithril-node-render: build virtual trees from generated data, diff successive trees and
// patch a (min-document) DOM with virtual-dom; build mithril vnodes with hyperscript and render them to HTML.
import hNs from "virtual-dom/h.js";
import diffNs from "virtual-dom/diff.js";
import patchNs from "virtual-dom/patch.js";
import createNs from "virtual-dom/create-element.js";
import mNs from "mithril/hyperscript.js";
import renderNs from "mithril-node-render";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const fn = (m: any) => typeof m == "function" ? m : m.default, h = fn(hNs), diff = fn(diffNs), patch = fn(patchNs), createElement = fn(createNs), m = fn(mNs), render: any = (renderNs as any).sync ? renderNs : (renderNs as any).default;
type Row = { id: number; label: string; done: boolean; n: number };
const rows: Row[] = Array.from({ length: 60 }, (_, id) => ({ id, label: word() + " " + word(), done: rnd(2) == 0, n: rnd(100) }));
const view = (rs: Row[], sel: number) => h("div#app.list", { className: "list n" + rs.length, style: { width: rs.length * 3 + "px" } }, [h("h1", "Items (" + rs.filter(r => r.done).length + ")"), h("ul", rs.map(r => h("li", { key: r.id, className: (r.done ? "done" : "") + (r.id == sel ? " sel" : ""), attributes: { "data-n": String(r.n) } }, [h("span.label", r.label), r.n > 50 ? h("b", String(r.n)) : h("i", [String(r.n), " ", h("small", "low")]), h("input", { type: "checkbox", checked: r.done })]))), rs.length % 2 ? h("footer", "odd") : null]);
let hsh = 288, acc = 0, tree = view(rows, 0), root = createElement(tree);
for (let i = 0; i < 2600; i++) {
  const k = rnd(6); if (k == 0 && rows.length < 90) rows.splice(rnd(rows.length), 0, { id: 1000 + i, label: word(), done: false, n: rnd(100) }); else if (k == 1 && rows.length > 30) rows.splice(rnd(rows.length), 1); else if (k == 2) { const a = rnd(rows.length), b = rnd(rows.length), t = rows[a]; rows[a] = rows[b]; rows[b] = t; } else if (k == 3) rows[rnd(rows.length)].done = rnd(2) == 0; else if (k == 4) rows[rnd(rows.length)].label = word() + i; else rows[rnd(rows.length)].n = rnd(100);
  const next = view(rows, rnd(rows.length)), patches = diff(tree, next), count = Object.keys(patches).length - 1; root = patch(root, patches); tree = next;
  let s = count + ":" + root.childNodes.length + ":" + root.childNodes[1].childNodes.length + ":" + root.className;
  if (i % 40 == 0) { s += "|" + String(root).length + ":" + hash(0, String(root)); const vn = m("section.page", { id: "p" + i, class: i % 2 ? "odd" : undefined, style: { color: "red", marginTop: i % 9 + "px" }, "data-x": "a\"b<c" }, [m("h2", rows[0].label + " & co"), m("ul", rows.slice(0, 25).map(r => m("li", { key: r.id, class: r.done ? "done" : "" }, [m("span", r.label), m("input[type=checkbox]", { checked: r.done, disabled: r.n > 80 }), r.n > 50 ? m("b", r.n) : null, m.trust("<em>" + r.n + "</em>"), m.fragment({}, [m("i", "f"), "text <>"])]))), m("textarea", { value: word() }), m("br"), m("img[alt=pic]", { src: "/" + word() + ".png" })]), html = render.sync(vn, { strict: i % 80 == 0 }); s += "|" + html.length + ":" + hash(0, html); }
  acc += s.length; hsh = hash(hsh, s);
}
console.log("acc", acc, "rows", rows.length, "hash", hsh);

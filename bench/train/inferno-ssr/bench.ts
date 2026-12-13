// inferno + inferno-create-element + inferno-server: virtual-DOM trees of class and function components rendered to
// HTML strings over generated data (props, children, keyed lists, styles, escaping).
import { Component } from "inferno";
import { createElement as e } from "inferno-create-element";
import { renderToString, renderToStaticMarkup } from "inferno-server";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
class Badge extends Component<any, any> { render() { const { n, kind } = this.props as any; return e("span", { className: "badge badge-" + kind, "data-n": n, style: { "font-weight": n > 50 ? "bold" : "normal", "margin-left": (n % 7) + "px" } }, n > 99 ? "99+" : String(n)); } }
class Counter extends Component<any, any> { constructor(p: any) { super(p); this.state = { v: p.start * 2 }; } componentWillMount() { this.setState({ v: (this.state as any).v + 1 }); } render() { return e("b", null, "count:", (this.state as any).v); } }
function Item({ item, depth }: any): any { return e("li", { id: "i" + item.id, className: item.done ? "done" : null }, e("label", { for: "c" + item.id }, item.title, " ", e(Badge, { n: item.count, kind: item.kind })), e("input", { type: "checkbox", checked: item.done, disabled: item.count == 0 }), item.note ? e("p", { dangerouslySetInnerHTML: { __html: "<em>" + item.note + "</em>" } }) : null, item.children.length ? e(List, { items: item.children, depth: depth + 1 }) : e("i", null, "<", item.kind, "> & \"", item.children.length, "\""), item.id % 5 == 0 ? e(Counter, { start: item.count }) : null); }
function List({ items, depth }: any): any { return e(depth % 2 ? "ol" : "ul", { className: "list depth-" + depth }, items.map((it: any) => e(Item, { key: it.id, item: it, depth }))); }
let uid = 0; function item(d: number): any { return { id: uid++, title: word() + " " + word(), count: rnd(120), kind: ["new", "hot", "old"][rnd(3)], done: rnd(2) == 0, note: rnd(4) == 0 ? word() + " & <" + word() + ">" : "", children: d > 2 ? [] : Array.from({ length: rnd(4) }, () => item(d + 1)) }; }
let h = 276, out = 0;
for (let i = 0; i < 1400; i++) {
  uid = 0; const data = Array.from({ length: 4 + rnd(8) }, () => item(0)), tree = e("div", { id: "app", title: "a \"quoted\" <title>" }, e("h1", null, word(), " ", i), e(List, { items: data, depth: 0 }), e("textarea", { value: word() + "\n</textarea>" }), e("svg", { viewBox: "0 0 10 10" }, e("circle", { cx: 5, cy: 5, r: i % 5, "stroke-width": 2 })));
  const html = i % 3 == 0 ? renderToStaticMarkup(tree) : renderToString(tree); out += html.length; h = hash(h, html);
}
console.log("out", out, "hash", h);

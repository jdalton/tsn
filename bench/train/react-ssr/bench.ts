// react + react-dom/server: render generated component trees to static markup — function components with props and
// children, context, memo, fragments, lists with keys, conditional branches, attributes and escaping.
import ReactNs from "react";
import ReactDOMServerNs from "react-dom/server";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const React: any = (ReactNs as any).createElement ? ReactNs : (ReactNs as any).default, Server: any = (ReactDOMServerNs as any).renderToStaticMarkup ? ReactDOMServerNs : (ReactDOMServerNs as any).default, e = React.createElement;
const Theme = React.createContext("light");
const Badge = React.memo(({ n, kind }: any) => e("span", { className: "badge badge-" + kind, "data-n": n, style: { fontWeight: n > 50 ? "bold" : "normal", marginLeft: n % 7 } }, n > 99 ? "99+" : n));
function Item({ item, depth }: any) { const theme = React.useContext(Theme), id = React.useId(), [open] = React.useState(item.id % 3 == 0); return e("li", { id: "i" + item.id, className: [theme, open ? "open" : null].filter(Boolean).join(" "), "aria-labelledby": id.length > 0 ? "x" : undefined }, e("label", { htmlFor: "c" + item.id }, item.title, " ", e(Badge, { n: item.count, kind: item.kind })), e("input", { type: "checkbox", id: "c" + item.id, defaultChecked: item.done, disabled: item.count == 0, readOnly: true }), item.note ? e("p", { dangerouslySetInnerHTML: { __html: "<em>" + item.note + "</em>" } }) : null, open && item.children.length ? e(List, { items: item.children, depth: depth + 1 }) : e(React.Fragment, null, "<", item.kind, "> & \"", item.children.length, "\"")); }
function List({ items, depth }: any) { return e(depth % 2 ? "ol" : "ul", { className: "list depth-" + depth }, items.map((it: any) => e(Item, { key: it.id, item: it, depth }))); }
function Page({ data, title }: any) { const total = React.useMemo(() => data.reduce((a: number, d: any) => a + d.count, 0), [data]); return e("html", { lang: "en" }, e("head", null, e("title", null, title), e("meta", { charSet: "utf-8" })), e("body", null, e("h1", { title: "a \"quoted\" <title>" }, title, " (", total, ")"), e(Theme.Provider, { value: total % 2 ? "dark" : "light" }, e(List, { items: data, depth: 0 })), e("table", null, e("tbody", null, data.slice(0, 4).map((d: any, i: number) => e("tr", { key: i }, e("td", { colSpan: 2 }, d.title), e("td", null, d.count.toFixed(1)))))), e("textarea", { defaultValue: title + "\n</textarea>" }), e("select", { defaultValue: "b" }, e("option", { value: "a" }, "A"), e("option", { value: "b" }, "B")))); }
let uid = 0; function item(d: number): any { return { id: uid++, title: word() + " " + word(), count: rnd(120), kind: ["new", "hot", "old"][rnd(3)], done: rnd(2) == 0, note: rnd(4) == 0 ? word() + " & <" + word() + ">" : "", children: d > 2 ? [] : Array.from({ length: rnd(4) }, () => item(d + 1)) }; }
let h = 275, out = 0;
for (let i = 0; i < 800; i++) {
  uid = 0; const data = Array.from({ length: 4 + rnd(8) }, () => item(0)), html = Server.renderToStaticMarkup(e(Page, { data, title: word() + " " + i })), html2 = i % 4 == 0 ? Server.renderToString(e(List, { items: data.slice(0, 2), depth: 1 })) : "";
  out += html.length + html2.length; h = hash(h, html + html2);
}
console.log("out", out, "hash", h, React.version.split(".")[0]);

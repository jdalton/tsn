// react + react-dom/server: render generated component trees to static markup: function components with hooks (useState,
// useMemo, useReducer, useContext, useId), class components, context, fragments, keyed lists, memo / forwardRef, style objects.
import React from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const el = React.createElement;
const Theme = React.createContext({ color: "blue", depth: 0 });
function Badge(p: any) { const t = React.useContext(Theme); const [n] = React.useState(() => p.n * 2); const id = React.useId(); const label = React.useMemo(() => p.label.toUpperCase() + ":" + n, [p.label, n]); return el("span", { className: "badge badge-" + t.color, "data-depth": t.depth, title: p.title, id }, label); }
function Counter(p: any) { const [s, dispatch] = React.useReducer((st: number, a: number) => st + a, p.start); const r = React.useRef(s); const cb = React.useCallback(() => dispatch(1), []); return el("button", { onClick: cb, disabled: s % 2 == 0, "aria-pressed": s > 5, value: r.current }, "count ", s); }
class Card extends React.Component<any, any> {
  constructor(p: any) { super(p); this.state = { open: p.id % 2 == 0 }; }
  render() { const p = this.props; return el("div", { className: ["card", this.state.open && "open", p.wide ? "wide" : null].filter(Boolean).join(" "), style: { width: p.w, opacity: p.id % 3 / 2, "--x": p.id, backgroundColor: p.wide ? "#eee" : undefined, WebkitLineClamp: 2 }, id: "c" + p.id },
    el("h2", null, p.title, " <", p.id, ">"), el(Theme.Provider, { value: { color: p.wide ? "red" : "green", depth: p.depth } }, p.children), this.state.open ? el("footer", { dangerouslySetInnerHTML: { __html: "<i>" + p.title + "</i>" } }) : null); }
}
const Fancy = React.memo(React.forwardRef((p: any, ref: any) => el("em", { ref, className: p.kind }, p.children)));
function Wrap(p: any) { return el(React.Fragment, null, React.Children.map(p.children, (k: any, i: number) => (React.isValidElement(k) ? React.cloneElement(k as any, { "data-i": i }) : el(Fancy, { kind: "t" }, k)))); }
function List(p: any): any { return el("ul", { className: "list" }, p.items.map((it: any) => el("li", { key: it.id, className: it.done ? "done" : undefined }, el("input", { type: "checkbox", checked: it.done, readOnly: true }), el("label", { htmlFor: "i" + it.id }, it.text), it.sub ? el(List, { items: it.sub }) : null))); }
function items(d: number): any[] { const a: any[] = []; const n = 2 + rnd(6); for (let i = 0; i < n; i++) a.push({ id: rnd(1e6) * 10 + i, done: rnd(2) == 0, text: word() + " & \"" + word() + "\" <" + word() + ">", sub: d < 2 && rnd(4) == 0 ? items(d + 1) : null }); return a; }
function tree(id: number, d: number, key?: number): any { const kids: any[] = [el(Badge, { key: "b", n: id, label: word(), title: rnd(3) ? word() : undefined }), el(List, { key: "l", items: items(0) }), el(Counter, { key: "c", start: rnd(10) }), el(Wrap, { key: "w" }, "text " + word(), el("b", null, word()), rnd(100), null, false, el("br", null))]; if (d < 3) { const n = rnd(3); for (let i = 0; i < n; i++) kids.push(tree(id * 3 + i, d + 1, i)); } return el(Card, { key, id, title: word(), w: 100 + rnd(400), wide: rnd(2) == 0, depth: d }, kids); }
let h = 127, bytes = 0;
for (let i = 0; i < 700; i++) { const app = el("main", { lang: "en", tabIndex: 0, hidden: i % 7 == 0 }, tree(i, 0), el("textarea", { defaultValue: "v<" + i }), el("select", { defaultValue: "b" }, el("option", { value: "a" }, "A"), el("option", { value: "b" }, "B")), el("svg", { viewBox: "0 0 10 10", strokeWidth: 2 }, el("path", { d: "M0 0L" + i + " 5", fillOpacity: 0.5 }))); const html = i % 5 == 0 ? renderToString(app) : renderToStaticMarkup(app); bytes += html.length; h = hash(h, html); }
console.log("bytes", bytes, "hash", h, React.version.length > 0);

// preact + preact-render-to-string: render generated component trees to HTML strings: function and class components,
// props / children, context, fragments, lists with keys, style objects, escaping, dangerouslySetInnerHTML and hooks (useState,
// useMemo, useContext, useReducer) on the server path.
import { h as el, Component, Fragment, createContext, toChildArray, cloneElement, isValidElement } from "preact";
import { useState, useMemo, useContext, useReducer, useRef, useCallback } from "preact/hooks";
import { renderToString } from "preact-render-to-string";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Theme = createContext({ color: "blue", depth: 0 });
function Badge(p: any) { const t = useContext(Theme); const [n] = useState(() => p.n * 2); const label = useMemo(() => p.label.toUpperCase() + ":" + n, [p.label, n]); return el("span", { class: "badge badge-" + t.color, "data-depth": t.depth, title: p.title }, label); }
function Counter(p: any) { const [s, dispatch] = useReducer((st: number, a: number) => st + a, p.start); const r = useRef(s); const cb = useCallback(() => dispatch(1), []); return el("button", { onClick: cb, disabled: s % 2 == 0, "aria-pressed": s > 5, value: r.current }, "count ", s); }
class Card extends Component<any, any> {
  constructor(p: any) { super(p); this.state = { open: p.id % 2 == 0 }; }
  render() { const p = this.props; return el("div", { class: ["card", this.state.open && "open", p.wide ? "wide" : null].filter(Boolean).join(" "), style: { width: p.w + "px", opacity: p.id % 3 / 2, "--x": p.id, backgroundColor: p.wide ? "#eee" : undefined }, id: "c" + p.id },
    el("h2", null, p.title, " <", p.id, ">"), el(Theme.Provider, { value: { color: p.wide ? "red" : "green", depth: p.depth } }, p.children), this.state.open ? el("footer", { dangerouslySetInnerHTML: { __html: "<i>" + p.title + "</i>" } }) : null); }
}
function Wrap(p: any) { const kids = toChildArray(p.children); return el(Fragment, null, kids.map((k: any, i: number) => isValidElement(k) ? cloneElement(k, { "data-i": i }) : el("em", null, k))); }
function List(p: any) { return el("ul", { class: "list" }, p.items.map((it: any) => el("li", { key: it.id, class: it.done ? "done" : undefined }, el("input", { type: "checkbox", checked: it.done, readOnly: true }), el("label", { for: "i" + it.id }, it.text), it.sub ? el(List, { items: it.sub }) : null))); }
function items(d: number): any[] { const a: any[] = []; const n = 2 + rnd(6); for (let i = 0; i < n; i++) a.push({ id: rnd(1e6), done: rnd(2) == 0, text: word() + " & \"" + word() + "\" <" + word() + ">", sub: d < 2 && rnd(4) == 0 ? items(d + 1) : null }); return a; }
function tree(id: number, d: number): any { const kids: any[] = [el(Badge, { n: id, label: word(), title: rnd(3) ? word() : undefined }), el(List, { items: items(0) }), el(Counter, { start: rnd(10) }), el(Wrap, null, "text " + word(), el("b", null, word()), rnd(100), null, false, el("br", null))]; if (d < 3) { const n = rnd(3); for (let i = 0; i < n; i++) kids.push(tree(id * 3 + i, d + 1)); } return el(Card, { id, title: word(), w: 100 + rnd(400), wide: rnd(2) == 0, depth: d }, kids); }
let h = 91, bytes = 0;
for (let i = 0; i < 2500; i++) { const html = renderToString(el("main", { lang: "en", tabIndex: 0, hidden: i % 7 == 0 }, tree(i, 0), el("textarea", { value: "v<" + i }), el("select", { value: "b" }, el("option", { value: "a" }, "A"), el("option", { value: "b" }, "B")))); bytes += html.length; h = hash(h, html); }
console.log("bytes", bytes, "hash", h);

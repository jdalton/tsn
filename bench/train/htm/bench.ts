// htm: tagged-template JSX-like markup compiled to vnode objects (built once per template, cached), with dynamic values, components, fragments, and a walk over the generated trees.
import htm from "htm";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type VNode = { tag: any; props: any; children: any[] };
function h(tag: any, props: any, ...children: any[]): VNode { return { tag, props, children }; }
const html = htm.bind(h);
function Item(p: any, ...kids: any[]) { return html`<li class=${p.cls} data-id=${p.id}>${p.label}${kids}</li>`; }
function render(n: any): string { if (n == null || n === false) return ""; if (typeof n === "string" || typeof n === "number") return String(n); if (Array.isArray(n)) return n.map(render).join(""); if (typeof n.tag === "function") return render(n.tag(n.props || {}, ...n.children)); let s = "<" + n.tag; if (n.props) for (const k of Object.keys(n.props).sort()) s += " " + k + '="' + n.props[k] + '"'; return s + ">" + n.children.map(render).join("") + "</" + n.tag + ">"; }
let acc = 0, hh = 3;
const words = ["red", "green", "blue", "x", "y", "z", "open", "closed"];
for (let i = 0; i < 25000; i++) {
  const n = 1 + rnd(8), items: any[] = [];
  for (let j = 0; j < n; j++) items.push(html`<${Item} id=${i * 10 + j} cls=${words[rnd(8)]} label=${"item " + j}><b>bold ${j}</b> <i>it</i></${Item}>`);
  const tree = html`<div id="root" class="a ${words[rnd(8)]}" ...${{ title: "t" + i, hidden: rnd(2) == 0 }}>
    <h1>Title ${i}</h1>
    <ul>${items}</ul>
    ${rnd(3) == 0 ? html`<p>extra <em>${i}</em></p>` : null}
    <input type="text" value=${"v" + i} disabled />
  </div>`;
  const s = render(tree); acc += s.length; hh = hash(hh, s);
}
console.log("acc", acc, "hash", hh);

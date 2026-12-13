// postcss-value-parser + postcss-selector-parser: parse generated CSS declaration values (functions, units, urls, commas,
// strings) and selectors (compound, combinators, attributes, pseudo-classes with arguments), walk and rewrite the nodes
// and print them back.
import valueParser from "postcss-value-parser";
import selectorParser from "postcss-selector-parser";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const units = ["px", "em", "rem", "%", "vh", "deg", "s", "ms", ""];
function num(): string { return (rnd(2000) / 10 - 50) + units[rnd(units.length)]; }
function value(d: number): string {
  switch (rnd(d > 2 ? 5 : 9)) {
    case 0: return num();
    case 1: return word();
    case 2: return "#" + (rnd(0xffffff) + 0x1000000).toString(16).slice(1);
    case 3: return "\"" + word() + " " + word() + "\"";
    case 4: return num() + " " + num();
    case 5: return "calc(" + value(d + 1) + " + " + value(d + 1) + " * 2)";
    case 6: return "url(/img/" + word() + ".png)";
    case 7: return "rgba(" + rnd(255) + ", " + rnd(255) + "," + rnd(255) + " , 0." + rnd(9) + ")";
    default: return "var(--" + word() + ", " + value(d + 1) + ") " + value(d + 1) + ", linear-gradient(to right, " + value(d + 1) + " 0%, " + value(d + 1) + " 100%)";
  }
}
function simple(): string {
  switch (rnd(8)) {
    case 0: return word();
    case 1: return "." + word();
    case 2: return "#" + word() + rnd(9);
    case 3: return "[data-" + word() + (rnd(2) ? "=\"" + word() + "\"" : "^='" + word() + "' i") + "]";
    case 4: return ":hover";
    case 5: return ":not(." + word() + ", " + word() + " > ." + word() + ")";
    case 6: return "::before";
    default: return ":nth-child(" + (1 + rnd(5)) + "n + " + rnd(4) + ")";
  }
}
const comb = [" ", " > ", " + ", " ~ ", ""];
function selector(): string { let s = ""; const groups = 1 + rnd(3); for (let g = 0; g < groups; g++) { if (g) s += ", "; const n = 1 + rnd(5); for (let i = 0; i < n; i++) s += (i ? comb[rnd(comb.length)] : "") + (i && s.endsWith(":before") ? "" : simple()); } return s; }
let h = 77, nodes = 0, fns = 0, px = 0, classes = 0, bytes = 0;
const kinds = new Map<string, number>();
const prefixer = selectorParser((root: any) => { root.walkClasses((c: any) => { classes++; c.value = "p-" + c.value; }); root.walkPseudos((p: any) => { if (p.value === ":hover") p.replaceWith(selectorParser.pseudo({ value: ":focus-visible" })); }); root.walkAttributes((a: any) => { if (a.operator === "^=") a.remove(); }); });
for (let i = 0; i < 9000; i++) {
  const v = value(0);
  const p = valueParser(v);
  p.walk((n: any) => { nodes++; if (n.type === "function") { fns++; if (n.value === "rgba") n.value = "rgb"; } else if (n.type === "word") { const u = valueParser.unit(n.value); if (u && u.unit === "px") { px++; n.value = (Number(u.number) / 16) + "rem"; } } return undefined; });
  const out = p.toString(); bytes += out.length; h = hash(h, out);
  if (i % 3 == 0) h = hash(h, valueParser.stringify(p.nodes.filter((n: any) => n.type !== "space")));
  const sel = selector();
  const res = prefixer.processSync(sel); bytes += res.length; h = hash(h, res);
  if (i % 2 == 0) selectorParser((root: any) => { root.walk((n: any) => { kinds.set(n.type, (kinds.get(n.type) ?? 0) + 1); }); h = hash(h, String(root.nodes.length) + root.first.toString().trim()); }).processSync(sel, { lossless: false });
}
console.log("nodes", nodes, "fns", fns, "px", px, "classes", classes, "bytes", bytes, "hash", h);
console.log([...kinds].sort().join(" "));

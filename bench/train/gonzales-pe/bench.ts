// gonzales-pe: parse generated CSS / SCSS / Less, walk the tree, rename nodes and print it back.
import gonzales from "gonzales-pe";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const props = ["color", "margin", "padding", "font-size", "display", "width", "border", "background"];
const vals = ["red", "0 auto", "12px", "1.5em", "flex", "100%", "1px solid #ccc", "url(a.png)", "#fff", "rgba(0,0,0,.5)"];
function sel(): string { return [".", "#", "", "."][rnd(4)] + word() + (rnd(3) == 0 ? " > ." + word() : "") + (rnd(4) == 0 ? ":hover" : ""); }
function decl(scss: boolean): string { return props[rnd(props.length)] + ": " + (scss && rnd(4) == 0 ? "$" + word() : vals[rnd(vals.length)]) + (rnd(6) == 0 ? " !important" : "") + ";"; }
function block(scss: boolean, d: number): string { let s = sel() + " {"; for (let i = 0; i < 1 + rnd(4); i++) s += " " + decl(scss); if (scss && d < 2 && rnd(3) == 0) s += " " + block(scss, d + 1); if (scss && rnd(4) == 0) s += " &:focus { " + decl(scss) + " }"; return s + " }\n"; }
const counts = new Map<string, number>(); let h = 23, len = 0;
for (let i = 0; i < 900; i++) {
  const syntax = ["css", "scss", "less"][rnd(3)], scss = syntax == "scss";
  let src = scss ? "$" + word() + ": 4px;\n" : ""; if (rnd(3) == 0) src += "@media (max-width: " + rnd(900) + "px) { " + block(false, 0) + "}\n"; for (let j = 0; j < 2 + rnd(5); j++) src += block(scss, 0);
  if (syntax == "less") src = src.replace(/&:focus/g, "&:active");
  const tree = gonzales.parse(src, { syntax });
  tree.traverse((n: any) => { counts.set(n.type, (counts.get(n.type) || 0) + 1); if (n.type == "ident" && n.content == "red") n.content = "blue"; });
  const out = tree.toString(); len += out.length; h = hash(h, out);
  if (out.replace(/blue/g, "red") != src) console.log("roundtrip differs", i);
  if (i % 100 == 0) console.log(syntax, tree.length, out.split("\n")[0].slice(0, 70));
}
console.log("len", len, "hash", h);
console.log([...counts].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => k + "=" + v).join(" "));

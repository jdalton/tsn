// notepack.io + yallist + tinydate + micromustache + just-diff + cssesc: MessagePack encoding of generated objects,
// a doubly linked list, date formatting from a template, logic-less templates with nested paths, structural diffs as
// JSON-patch operations, and CSS identifier / string escaping.
import notepackNs from "notepack.io";
import * as yallistNs from "yallist";
import tinydateNs from "tinydate";
import * as mmNs from "micromustache";
import * as justDiffNs from "just-diff";
import cssescNs from "cssesc";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const notepack: any = (notepackNs as any).encode ? notepackNs : (notepackNs as any).default, Yallist: any = (yallistNs as any).Yallist ?? (yallistNs as any).default, tinydate: any = typeof tinydateNs == "function" ? tinydateNs : (tinydateNs as any).default, mm: any = (mmNs as any).render ? mmNs : (mmNs as any).default, jd: any = (justDiffNs as any).diff ? justDiffNs : (justDiffNs as any).default, cssesc: any = typeof cssescNs == "function" ? cssescNs : (cssescNs as any).default;
function val(d: number): any { const k = rnd(d > 2 ? 6 : 9); return k == 0 ? rnd(1e6) - 5e5 : k == 1 ? rnd(1000) / 8 : k == 2 ? word() + " é " + word() : k == 3 ? rnd(2) == 0 : k == 4 ? null : k == 5 ? rnd(200) : k == 6 ? Array.from({ length: rnd(6) }, () => val(d + 1)) : k == 7 ? obj(d + 1) : Buffer.from(word()); }
function obj(d: number): any { const o: any = {}; for (let i = 1 + rnd(6); i > 0; i--) o[word() + rnd(4)] = val(d); return o; }
const stamp = tinydate("{YYYY}-{MM}-{DD}T{HH}:{mm}:{ss}.{fff} [{YY}]"), render = mm.compile("{{user.name}} <{{user.mail}}> has {{items.0.n}} + {{items.1.n}} of {{ total }}; {{missing}}{{ deep.a.b.c }}"), list = Yallist.create ? Yallist.create([]) : new Yallist();
let h = 301, bytes = 0;
for (let i = 0; i < 9000; i++) {
  const a = obj(0), enc = notepack.encode(a), back = notepack.decode(enc); bytes += enc.length; const strip = (v: any) => JSON.stringify(v, (k, x) => x && x.type == "Buffer" ? "b" + x.data.length : x);
  let s = enc.length + ":" + (strip(back) === strip(a));
  const b = JSON.parse(JSON.stringify(a, (k, x) => x && x.type == "Buffer" ? "buf" : x)), c = JSON.parse(JSON.stringify(b)); for (const k of Object.keys(c)) { const r = rnd(4); if (r == 0) delete c[k]; else if (r == 1) c[k] = val(2) instanceof Buffer ? 1 : rnd(99); else if (r == 2 && Array.isArray(c[k])) c[k].push(i); } c["new" + i % 3] = [i, { z: word() }];
  const ops = jd.diff(b, c), ptr = jd.diff(b, c, jd.jsonPatchPathConverter); s += "|" + ops.length + ":" + ops.map((o: any) => o.op[0] + o.path.join(".")).join(",") + ":" + (ptr[0] ? ptr[0].path : "");
  s += "|" + stamp(new Date(2020 + rnd(6), rnd(12), 1 + rnd(28), 10 + rnd(6), rnd(60), rnd(60), rnd(1000))) + "|" + render.render({ user: { name: word(), mail: word() + "@x.org" }, items: [{ n: rnd(9) }, { n: rnd(9) }], total: i, deep: { a: { b: { c: word() } } } }) + ":" + mm.render("{{a}}-{{b.c}}-{{ d[0] }}", { a: i, b: { c: word() }, d: [word()] }) + ":" + mm.renderFn("<{{x}}|{{y.z}}>", (path: string) => path.toUpperCase());
  s += "|" + cssesc(word() + " #" + i + ".é/" + (i % 2 ? "'" : "\"") + "\u{1F600}x:y", { isIdentifier: i % 2 == 0, quotes: i % 3 ? "double" : "single", wrap: i % 4 == 0, escapeEverything: i % 9 == 0 });
  if (i % 3 == 0) list.push(i); else if (i % 3 == 1) list.unshift(-i); else if (list.length > 40) { list.pop(); list.shift(); } if (i % 500 == 0) s += "|" + list.length + ":" + list.toArray().slice(0, 5).join(",") + ":" + list.map((x: number) => x * 2).reduce((p: number, x: number) => p + x, 0) + ":" + list.slice(2, 6).toArrayReverse().join(",") + ":" + list.reverse().head.value;
  h = hash(h, s);
}
console.log("bytes", bytes, "list", list.length, "hash", h);

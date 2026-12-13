// quill-delta: rich-text operational transforms: build generated deltas (insert / retain / delete with attributes), compose,
// transform against concurrent edits, invert, diff documents, slice, and iterate lines.
import DeltaNs from "quill-delta";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Delta: any = (DeltaNs as any).default ?? DeltaNs;
const attr = () => (rnd(3) == 0 ? [{ bold: true }, { italic: true }, { color: "#f00" }, { link: "http://" + word() }, { bold: null }][rnd(5)] : undefined);
function change(len: number): any { const d = new Delta(); let pos = 0; while (pos < len) { const n = 1 + rnd(Math.min(8, len - pos)); switch (rnd(5)) { case 0: d.insert(word() + (rnd(6) == 0 ? "\n" : " "), attr()); break; case 1: d.delete(n); pos += n; break; case 2: d.retain(n, attr()); pos += n; break; case 3: d.insert({ image: word() + ".png" }, { alt: word() }); break; default: d.retain(n); pos += n; } if (rnd(4) == 0) break; } return d; }
let h = 190, ops = 0, okT = 0, okI = 0;
for (let round = 0; round < 110; round++) {
  let doc = new Delta().insert("Title\n", { header: 1 }); for (let i = 0; i < 30; i++) doc = doc.insert(word() + " ", attr()).insert(i % 6 == 0 ? "\n" : "");
  for (let step = 0; step < 50; step++) {
    const len = doc.length(), a = change(len), b = change(len), bPrime = a.transform(b, true), aPrime = b.transform(a, false);
    const left = doc.compose(a).compose(bPrime), right = doc.compose(b).compose(aPrime); if (JSON.stringify(left.ops) === JSON.stringify(right.ops)) okT++;
    const inv = a.invert(doc), undone = doc.compose(a).compose(inv); if (JSON.stringify(undone.ops) === JSON.stringify(doc.ops)) okI++;
    const pos = rnd(len + 1); ops += a.ops.length + b.ops.length + a.transformPosition(pos, step % 2 == 0) + a.changeLength();
    doc = left; if (doc.length() > 900) doc = doc.slice(0, 500);
    if (step % 10 == 0) { const d2 = doc.compose(change(doc.length())), isDoc = d2.ops.every((o: any) => o.insert !== undefined); let lines = 0; doc.eachLine((l: any, at: any) => { lines += l.length() + (at.header ?? 0); }); h = hash(h, (isDoc ? JSON.stringify(doc.diff(d2).ops).length : -1) + ":" + lines + ":" + doc.filter((o: any) => typeof o.insert == "string").length + ":" + doc.reduce((n: number, o: any) => n + (o.attributes ? 1 : 0), 0) + ":" + doc.concat(a).length()); }
  }
  h = hash(h, JSON.stringify(doc.ops));
}
console.log("ops", ops, "transform ok", okT, "invert ok", okI, "hash", h);

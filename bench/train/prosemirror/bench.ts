// prosemirror-model + prosemirror-transform: build documents from a schema (paragraphs, headings, lists, marks), apply
// generated transform steps (insert, delete, replace, marks, wrap / lift, split / join), map positions and invert steps.
import { Schema, Node, Slice, Fragment } from "prosemirror-model";
import { Transform, Mapping, liftTarget, findWrapping, canSplit, canJoin, Step } from "prosemirror-transform";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const schema = new Schema({ nodes: { doc: { content: "block+" }, paragraph: { group: "block", content: "inline*", toDOM: () => ["p", 0] }, heading: { group: "block", content: "inline*", attrs: { level: { default: 1 } } }, blockquote: { group: "block", content: "block+" }, bullet_list: { group: "block", content: "list_item+" }, list_item: { content: "paragraph block*" }, code_block: { group: "block", content: "text*", marks: "", code: true }, image: { group: "inline", inline: true, attrs: { src: {} } }, hard_break: { group: "inline", inline: true }, text: { group: "inline" } }, marks: { strong: {}, em: {}, link: { attrs: { href: {} }, inclusive: false }, code: { excludes: "_" } } });
const N = schema.nodes, M = schema.marks;
const inline = (): Node[] => { const out: Node[] = []; const n = 1 + rnd(7); for (let i = 0; i < n; i++) out.push(rnd(12) == 0 ? N.image.create({ src: word() + ".png" }) : schema.text(word() + " ", rnd(3) == 0 ? [[M.strong.create(), M.em.create(), M.link.create({ href: "/" + word() })][rnd(3)]] : undefined)); return out; };
const block = (d: number): Node => { switch (rnd(d > 1 ? 3 : 7)) { case 0: return N.heading.create({ level: 1 + rnd(3) }, inline()); case 1: return N.code_block.create(null, schema.text("let " + word() + " = " + rnd(9) + ";")); case 3: return N.blockquote.create(null, [block(d + 1), block(d + 1)]); case 4: return N.bullet_list.create(null, [N.list_item.create(null, [N.paragraph.create(null, inline())]), N.list_item.create(null, [N.paragraph.create(null, inline()), block(d + 1)])]); default: return N.paragraph.create(null, inline()); } };
let h = 191, steps = 0, failed = 0, okInv = 0;
for (let round = 0; round < 300; round++) {
  const blocks: Node[] = []; for (let i = 0; i < 12; i++) blocks.push(block(0)); let doc = N.doc.create(null, blocks); doc.check();
  const start = doc, tr = new Transform(doc);
  for (let k = 0; k < 60; k++) { const size = tr.doc.content.size, a = rnd(size + 1), b = Math.min(size, a + rnd(12));
    try { switch (rnd(9)) { case 0: tr.insertText(word() + " ", a); break; case 1: tr.delete(a, b); break; case 2: tr.addMark(a, b, [M.strong.create(), M.em.create(), M.code.create()][rnd(3)]); break; case 3: tr.removeMark(a, b, M.strong); break; case 4: { const $a = tr.doc.resolve(a); if ($a.parent.inlineContent && canSplit(tr.doc, a)) tr.split(a); break; } case 5: { const $a = tr.doc.resolve(a), range = $a.blockRange(tr.doc.resolve(b)); if (range) { const w = findWrapping(range, N.blockquote); if (w) tr.wrap(range, w); } break; } case 6: { const $a = tr.doc.resolve(a), range = $a.blockRange(); if (range) { const t = liftTarget(range); if (t != null) tr.lift(range, t); } break; } case 7: tr.replaceWith(a, b, N.paragraph.create(null, inline())); break; default: { if (a > 0 && a < size && canJoin(tr.doc, a)) tr.join(a); else tr.replace(a, b, new Slice(Fragment.from(schema.text(word())), 0, 0)); } } } catch (e: any) { failed++; } }
  steps += tr.steps.length; const map = tr.mapping, pos = rnd(start.content.size), mp = map.map(pos, -1), res = map.mapResult(pos);
  let back = tr.doc; for (let i = tr.steps.length - 1; i >= 0; i--) { const r = tr.steps[i].invert(tr.docs[i]).apply(back); if (r.doc) back = r.doc; } if (back.eq(start)) okInv++;
  const json = tr.doc.toJSON(), re = Node.fromJSON(schema, json), sj = tr.steps.slice(0, 5).map(s => Step.fromJSON(schema, s.toJSON())); let texts = 0, marks = 0; tr.doc.descendants(n => { if (n.isText) { texts += n.text!.length; marks += n.marks.length; } return true; });
  h = hash(h, tr.doc.textBetween(0, tr.doc.content.size, "\n", "*") + ":" + mp + ":" + res.deleted + ":" + re.eq(tr.doc) + ":" + sj.length + ":" + texts + ":" + marks + ":" + tr.doc.nodeSize + ":" + tr.doc.slice(Math.min(3, tr.doc.content.size), Math.max(3, tr.doc.content.size - 3)).content.size + ":" + new Mapping(map.maps.slice(0, 3)).map(pos) + ":" + tr.doc.toString().length + ":" + (start.content.findDiffStart(tr.doc.content) ?? -1));
}
console.log("steps", steps, "failed", failed, "inverted", okInv, "hash", h);

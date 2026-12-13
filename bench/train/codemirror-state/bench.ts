// @codemirror/state: editor state transactions over a generated document: text rope edits, change sets (compose, invert,
// map), multiple selections mapped through changes, state fields, facets, effects and annotations.
import { EditorState, Text, ChangeSet, EditorSelection, StateField, StateEffect, Facet, Annotation, Compartment, Transaction, RangeSetBuilder, RangeValue } from "@codemirror/state";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
class Mark extends RangeValue { tag: string; constructor(tag: string) { super(); this.tag = tag; } eq(o: Mark) { return o.tag == this.tag; } }
const addMark = StateEffect.define<{ from: number; to: number }>({ map: (v, ch) => ({ from: ch.mapPos(v.from), to: ch.mapPos(v.to, 1) }) }), note = Annotation.define<string>(), tabSize = new Compartment(), maxLen = Facet.define<number, number>({ combine: vs => (vs.length ? Math.min(...vs) : 1e9) });
const counter = StateField.define<{ edits: number; chars: number }>({ create: () => ({ edits: 0, chars: 0 }), update: (v, tr) => (tr.docChanged ? { edits: v.edits + 1, chars: v.chars + tr.changes.newLength - tr.changes.length } : v) });
const marks = StateField.define<{ from: number; to: number }[]>({ create: () => [], update(v, tr) { v = v.map(m => ({ from: tr.changes.mapPos(m.from), to: tr.changes.mapPos(m.to, 1) })).filter(m => m.to > m.from); for (const e of tr.effects) if (e.is(addMark)) v = v.concat([e.value]).slice(-30); return v; } });
const limit = EditorState.transactionFilter.of(tr => (tr.newDoc.length > tr.startState.facet(maxLen) ? [] : tr));
let h = 193, applied = 0, blocked = 0, okInv = 0;
for (let round = 0; round < 40; round++) {
  const lines: string[] = []; for (let i = 0; i < 400; i++) { let l = ""; const n = rnd(12); for (let k = 0; k < n; k++) l += word() + " "; lines.push(l); }
  let state = EditorState.create({ doc: Text.of(lines), selection: EditorSelection.create([EditorSelection.cursor(5), EditorSelection.range(40, 60)], 1), extensions: [counter, marks, limit, maxLen.of(30000), tabSize.of(EditorState.tabSize.of(4)), EditorState.allowMultipleSelections.of(true)] });
  const first = state.doc; let all = ChangeSet.empty(first.length);
  for (let k = 0; k < 250; k++) { const len = state.doc.length, from = rnd(len + 1), to = Math.min(len, from + rnd(20)); let spec: any;
    switch (rnd(8)) { case 0: spec = { changes: { from, insert: word() + (rnd(5) == 0 ? "\n" : " ") } }; break; case 1: spec = { changes: { from, to } }; break; case 2: spec = { changes: [{ from: 0, insert: "// " }, { from, to, insert: word().toUpperCase() }], annotations: note.of("multi") }; break; case 3: spec = state.replaceSelection(word()); break; case 4: spec = { selection: EditorSelection.create([EditorSelection.cursor(from), EditorSelection.range(to, Math.min(len, to + 5))]), scrollIntoView: true }; break; case 5: spec = { effects: [addMark.of({ from, to }), tabSize.reconfigure(EditorState.tabSize.of(2 + k % 7))] }; break; case 6: spec = state.changeByRange(r => ({ changes: { from: r.from, insert: "<" }, range: EditorSelection.cursor(r.head + 1) })); break; default: spec = { changes: { from: Math.max(0, len - 5), insert: (word() + "\n").repeat(1 + rnd(3)) }, userEvent: "input.type" }; }
    const tr: Transaction = state.update(spec); if (tr.docChanged || tr.selection || tr.effects.length) applied++; else blocked++; all = all.compose(tr.changes); state = tr.state; }
  const inv = all.invert(first); if (inv.apply(state.doc).eq(first)) okInv++;
  const b = new RangeSetBuilder<Mark>(); for (const m of state.field(marks).slice().sort((x, y) => x.from - y.from || x.to - y.to)) b.add(m.from, m.to, new Mark("m")); const rs = b.finish(); let covered = 0; rs.between(0, state.doc.length, (f, t) => { covered += t - f; });
  const line = state.doc.lineAt(Math.min(state.doc.length, 1000)), c = state.field(counter); let iter = 0; for (const l of state.doc.iterLines(1, Math.min(50, state.doc.lines))) iter += l.length;
  h = hash(h, state.doc.length + ":" + state.doc.lines + ":" + line.number + line.text + ":" + c.edits + ":" + c.chars + ":" + state.selection.ranges.map(r => r.from + "-" + r.to).join() + ":" + state.tabSize + ":" + covered + ":" + iter + ":" + state.sliceDoc(10, 60) + ":" + JSON.stringify(all.toJSON()).length + ":" + all.mapPos(100, -1) + ":" + state.wordAt(Math.min(state.doc.length, 200))?.from + ":" + state.doc.slice(5, 500).replace(10, 20, Text.of(["x", "y"])).length + ":" + JSON.stringify(state.toJSON()).length);
}
console.log("applied", applied, "blocked", blocked, "inverted", okInv, "hash", h);

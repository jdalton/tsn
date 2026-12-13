// yjs: three replicas of a shared document (text with formatting, a map, nested arrays) edited concurrently with generated
// operations, synchronised through state vectors and binary updates, with snapshots, undo / redo and relative positions.
import * as Y from "yjs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function mkDoc(id: number): Y.Doc { const d = new Y.Doc({ guid: "bench", gc: id != 3 }); d.clientID = id; return d; }
const sum = (u: Uint8Array) => { let s = 0; for (let i = 0; i < u.length; i++) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
let h = 183, bytes = 0, events = 0, same = 0;
for (let round = 0; round < 60; round++) {
  const docs = [mkDoc(1), mkDoc(2), mkDoc(3)]; docs[0].getText("t").observe(e => { events += e.delta.length; }); docs[1].getMap("m").observeDeep(es => { events += es.length; });
  const um = new Y.UndoManager(docs[0].getText("t"), { captureTimeout: 0 });
  for (let step = 0; step < 240; step++) {
    const d = docs[rnd(3)], t = d.getText("t"), m = d.getMap<any>("m"), a = d.getArray<any>("a");
    d.transact(() => { switch (rnd(9)) { case 0: case 1: case 2: t.insert(rnd(t.length + 1), word() + " ", rnd(4) == 0 ? { bold: true } : undefined); break; case 3: if (t.length > 4) t.delete(rnd(t.length - 3), 1 + rnd(3)); break; case 4: if (t.length > 6) t.format(rnd(t.length - 5), 4, { italic: rnd(2) == 0 ? true : null }); break; case 5: m.set(words[rnd(6)], rnd(3) ? rnd(1000) : { n: word(), l: [rnd(9)] }); break; case 6: a.insert(rnd(a.length + 1), [rnd(100), word()]); break; case 7: if (a.length > 2) a.delete(rnd(a.length - 1), 1); else m.delete(words[rnd(6)]); break; default: { let sub = m.get("sub"); if (!(sub instanceof Y.Array)) { sub = new Y.Array(); m.set("sub", sub); } sub.push([step]); } } }, "local");
    if (step % 12 == 11) { const from = docs[rnd(3)], to = docs[rnd(3)]; if (from !== to) { const u = Y.encodeStateAsUpdate(from, Y.encodeStateVector(to)); bytes += u.length; Y.applyUpdate(to, u, "remote"); } }
    if (step % 60 == 59) { if (um.canUndo()) um.undo(); if (step % 120 == 119 && um.canRedo()) um.redo(); }
  }
  const snap = Y.snapshot(docs[2]), rel = Y.createRelativePositionFromTypeIndex(docs[0].getText("t"), Math.min(5, docs[0].getText("t").length));
  const ups = docs.map(d => Y.encodeStateAsUpdate(d)), merged = Y.mergeUpdates(ups), v2 = Y.encodeStateAsUpdateV2(docs[0]); for (const d of docs) Y.applyUpdate(d, merged);
  const texts = docs.map(d => d.getText("t").toString()), js = docs.map(d => { const m: any = d.getMap("m").toJSON(); return Object.keys(m).sort().map(k => k + "=" + JSON.stringify(m[k])).join(";") + JSON.stringify(d.getArray("a").toJSON()); }); if (texts[0] === texts[1] && texts[1] === texts[2] && js[0] === js[1] && js[1] === js[2]) same++;
  const abs = Y.createAbsolutePositionFromRelativePosition(rel, docs[0]), fresh = mkDoc(9); Y.applyUpdateV2(fresh, v2); const old = Y.createDocFromSnapshot(docs[2], snap);
  bytes += merged.length + v2.length; h = hash(h, texts[0] + js[0] + JSON.stringify(docs[1].getText("t").toDelta()).length + ":" + (abs ? abs.index : -1) + ":" + fresh.getText("t").length + ":" + old.getText("t").length + ":" + sum(Y.encodeStateVector(docs[0])) + ":" + Y.decodeStateVector(Y.encodeStateVector(docs[1])).size + ":" + sum(Y.diffUpdate(merged, Y.encodeStateVectorFromUpdate(ups[0]))));
  for (const d of docs) d.destroy();
}
console.log("bytes", bytes, "events", events, "converged", same, "hash", h);

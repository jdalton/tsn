// backbone (+ underscore): models with defaults / validation / computed attributes, collections with comparators and
// where / groupBy / pluck, change / add / remove / sort events and listenTo wiring, under generated operations (no DOM, no sync).
import * as BackboneNs from "backbone";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Backbone: any = (BackboneNs as any).default ?? BackboneNs;
const Todo = Backbone.Model.extend({ defaults: { title: "", done: false, priority: 1, tags: [] }, validate(attrs: any) { if (!attrs.title) return "title required"; if (attrs.priority < 0) return "bad priority"; return undefined; }, toggle() { this.set("done", !this.get("done")); }, label() { return (this.get("done") ? "[x] " : "[ ] ") + this.escape("title") + " p" + this.get("priority"); } });
const Todos = Backbone.Collection.extend({ model: Todo, comparator(a: any, b: any) { return b.get("priority") - a.get("priority") || a.id - b.id; }, done() { return this.where({ done: true }); }, remaining() { return this.filter((t: any) => !t.get("done")); } });
let h = 132, events = 0, invalid = 0, acc = 0;
for (let round = 0; round < 60; round++) {
  const list = new Todos(), watcher: any = Object.assign({}, Backbone.Events); let next = 1;
  watcher.listenTo(list, "add", (m: any) => { events++; acc += m.id; }); watcher.listenTo(list, "remove", () => { events++; }); watcher.listenTo(list, "change:done", (m: any, v: boolean) => { events++; acc += v ? 1 : -1; });
  watcher.listenTo(list, "change:priority", () => { events++; list.sort(); }); watcher.listenTo(list, "sort", () => { events++; }); watcher.listenTo(list, "invalid", () => { invalid++; }); list.on("all", (name: string) => { if (name.length == 5) acc++; }); watcher.listenToOnce(list, "reset", () => { events += 100; });
  for (let i = 0; i < 1200; i++) {
    switch (rnd(9)) {
      case 0: case 1: case 2: list.add({ id: next++, title: rnd(12) == 0 ? "" : word() + " <" + word() + ">", priority: rnd(5), tags: [word(), word()].slice(rnd(3)) }, { validate: true }); break;
      case 3: if (list.length) list.at(rnd(list.length)).toggle(); break;
      case 4: if (list.length > 30) list.remove(list.at(rnd(list.length))); break;
      case 5: if (list.length) { const m = list.at(rnd(list.length)); if (!m.set({ priority: rnd(7) - 1 }, { validate: true })) invalid++; } break;
      case 6: if (list.length) { const m = list.get(1 + rnd(next)); if (m) { m.set({ title: m.get("title") + "!", tags: m.get("tags").concat(word()) }); acc += m.changedAttributes() ? 1 : 0; if (m.hasChanged("title")) acc += m.previous("title").length; } } break;
      case 7: acc += list.done().length + list.remaining().length + list.pluck("priority").length + (list.findWhere({ priority: 3 }) ? 1 : 0); break;
      default: if (list.length) { const g = list.groupBy((t: any) => t.get("priority")); acc += Object.keys(g).length + list.chain().map((t: any) => t.get("tags").length).reduce((a: number, b: number) => a + b, 0).value(); }
    }
  }
  h = hash(h, list.first(5).map((t: any) => t.label()).join("|") + JSON.stringify(list.last().toJSON()) + list.length + ":" + list.done().length + list.clone().length + list.at(0).cid.length + list.at(0).isValid());
  list.reset([{ id: 1, title: "only" }]); watcher.stopListening(); list.add({ id: 2, title: "after" }); list.off();
}
console.log("events", events, "invalid", invalid, "acc", acc, "hash", h, Backbone.VERSION.length > 0);

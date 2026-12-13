// mobx: observable stores with computed values, actions, reactions and autoruns over generated operations: makeAutoObservable
// classes, observable maps / arrays / sets, transactions, runInAction, when, intercept / observe, toJS.
import * as mobxNs from "mobx";
const { makeAutoObservable, observable, computed, autorun, reaction, runInAction, when, toJS, configure, observe, intercept, transaction, isObservable, untracked }: any = (mobxNs as any).default ?? mobxNs;

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
configure({ enforceActions: "never" });
class Todo { id: number; title: string; done = false; tags: string[] = []; constructor(id: number, title: string) { this.id = id; this.title = title; makeAutoObservable(this); } toggle() { this.done = !this.done; } get label() { return (this.done ? "[x] " : "[ ] ") + this.title + (this.tags.length ? " #" + this.tags.join(" #") : ""); } }
class Store {
  todos: Todo[] = []; filter = "all"; byId = new Map<number, Todo>(); seen = new Set<string>(); next = 1;
  constructor() { makeAutoObservable(this); }
  add(title: string) { const t = new Todo(this.next++, title); this.todos.push(t); this.byId.set(t.id, t); this.seen.add(title); return t; }
  remove(id: number) { const i = this.todos.findIndex(t => t.id === id); if (i >= 0) { this.todos.splice(i, 1); this.byId.delete(id); } }
  get visible() { return this.filter === "all" ? this.todos : this.todos.filter(t => (this.filter === "done") === t.done); }
  get doneCount() { return this.todos.reduce((n, t) => n + (t.done ? 1 : 0), 0); }
  get summary() { return this.doneCount + "/" + this.todos.length + " " + this.filter + " " + this.visible.length; }
  get tagIndex() { const m = new Map<string, number>(); for (const t of this.todos) for (const g of t.tags) m.set(g, (m.get(g) ?? 0) + 1); return [...m].sort().map(e => e.join(":")).join(","); }
}
let h = 128, runs = 0, reactions = 0, acc = 0, blocked = 0;
for (let round = 0; round < 12; round++) {
  const s = new Store();
  const d1 = autorun(() => { runs++; h = (Math.imul(h, 31) + s.summary.length) | 0; });
  const d2 = reaction(() => s.doneCount, (n, prev) => { reactions++; acc += n - prev; });
  const d3 = reaction(() => s.visible.map(t => t.id), ids => { reactions++; acc += ids.length; }, { equals: (a: number[], b: number[]) => a.length === b.length && a.every((x, k) => x === b[k]) });
  const d4 = reaction(() => s.tagIndex, v => { h = hash(h, v); }, { delay: 0, fireImmediately: false, scheduler: (run: () => void) => run() } as any);
  const box = observable.box(0), price = observable({ net: 100, vat: 0.2, get gross() { return this.net * (1 + this.vat); } });
  const d5 = intercept(price, "net", (ch: any) => { if (ch.newValue < 0) { blocked++; return null; } return ch; }), d6 = observe(price, "gross" as any, (ch: any) => { acc += Math.round(ch.newValue); });
  let fired = 0; when(() => box.get() > 50, () => { fired++; });
  for (let i = 0; i < 1500; i++) {
    switch (rnd(9)) {
      case 0: case 1: s.add(word() + " " + rnd(100)); break;
      case 2: if (s.todos.length) s.todos[rnd(s.todos.length)].toggle(); break;
      case 3: if (s.todos.length > 20) s.remove(s.todos[rnd(s.todos.length)].id); break;
      case 4: s.filter = ["all", "done", "open"][rnd(3)]; break;
      case 5: if (s.todos.length) { const t = s.todos[rnd(s.todos.length)]; runInAction(() => { t.tags.push(word()); if (t.tags.length > 3) t.tags.shift(); t.title = t.title + "!"; }); } break;
      case 6: transaction(() => { for (let k = 0; k < 5 && k < s.todos.length; k++) s.todos[k].done = k % 2 == 0; s.filter = "all"; }); break;
      case 7: price.net = rnd(300) - 20; price.vat = rnd(25) / 100; box.set(box.get() + 1); break;
      default: acc += untracked(() => s.visible.length) + (s.byId.has(rnd(s.next)) ? 1 : 0) + s.seen.size;
    }
  }
  const plain = toJS(s.todos.slice(0, 5)); h = hash(h, JSON.stringify(plain) + s.summary + fired + isObservable(s.todos) + price.gross.toFixed(2) + computed(() => s.todos.length * 2).get());
  d1(); d2(); d3(); d4(); d5(); d6();
}
console.log("runs", runs, "reactions", reactions, "acc", acc, "blocked", blocked, "hash", h);

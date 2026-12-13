// zustand (vanilla) + nanostores + jotai (vanilla) + valtio (vanilla) + @preact/signals-core: the same generated shopping-cart
// operations driven through five state libraries, each with subscriptions and derived values.
import { createStore } from "zustand/vanilla";
import { subscribeWithSelector } from "zustand/middleware";
import { atom as natom, map as nmap, computed as ncomputed, batched } from "nanostores";
import { atom, createStore as jotaiStore } from "jotai/vanilla";
import { proxy, subscribe, snapshot } from "valtio/vanilla";
import { signal, computed, effect, batch } from "@preact/signals-core";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type Item = { id: number; qty: number; price: number };
let h = 130, notes = 0, acc = 0;
const z = createStore<any>()(subscribeWithSelector((set: any, get: any) => ({ items: [] as Item[], coupon: 0, add: (it: Item) => set((s: any) => ({ items: [...s.items, it] })), bump: (id: number) => set((s: any) => ({ items: s.items.map((i: Item) => (i.id === id ? { ...i, qty: i.qty + 1 } : i)) })), drop: (id: number) => set((s: any) => ({ items: s.items.filter((i: Item) => i.id !== id) })), total: () => get().items.reduce((t: number, i: Item) => t + i.qty * i.price, 0) * (1 - get().coupon) })));
z.subscribe(() => { notes++; }); (z as any).subscribe((s: any) => s.items.length, (n: number) => { acc += n; });
const nItems = natom<Item[]>([]), nMeta = nmap<{ coupon: number; note: string }>({ coupon: 0, note: "" }), nTotal = ncomputed([nItems, nMeta], (items, m) => items.reduce((t, i) => t + i.qty * i.price, 0) * (1 - m.coupon)), nCount = batched(nItems, i => i.length);
nTotal.subscribe(v => { notes++; acc += Math.round(v) & 7; }); nCount.listen(() => { notes++; });
const jItems = atom<Item[]>([]), jCoupon = atom(0), jTotal = atom(get => get(jItems).reduce((t, i) => t + i.qty * i.price, 0) * (1 - get(jCoupon))), jAdd = atom(null, (get, set, it: Item) => set(jItems, [...get(jItems), it])), js = jotaiStore();
js.sub(jTotal, () => { notes++; acc += Math.round(js.get(jTotal)) & 3; });
const v = proxy({ items: [] as Item[], coupon: 0, get total(): number { return this.items.reduce((t, i) => t + i.qty * i.price, 0) * (1 - this.coupon); } }); let vnotes = 0; subscribe(v, () => { vnotes++; }, true);
const sItems = signal<Item[]>([]), sCoupon = signal(0), sTotal = computed(() => sItems.value.reduce((t, i) => t + i.qty * i.price, 0) * (1 - sCoupon.value)), sBig = computed(() => sTotal.value > 5000);
effect(() => { notes++; acc += sBig.value ? 1 : 0; }); effect(() => { h = (Math.imul(h, 31) + Math.round(sTotal.value)) | 0; });
let next = 1;
for (let i = 0; i < 6000; i++) {
  const op = rnd(8), n = z.getState().items.length;
  if (op < 3 || n == 0) { const it = { id: next++, qty: 1 + rnd(4), price: rnd(5000) / 100 }; z.getState().add(it); nItems.set([...nItems.get(), it]); js.set(jAdd, it); v.items.push({ ...it }); sItems.value = [...sItems.value, it]; }
  else if (op < 5) { const id = z.getState().items[rnd(n)].id; z.getState().bump(id); nItems.set(nItems.get().map(x => (x.id === id ? { ...x, qty: x.qty + 1 } : x))); js.set(jItems, js.get(jItems).map(x => (x.id === id ? { ...x, qty: x.qty + 1 } : x))); const vi = v.items.find(x => x.id === id)!; vi.qty++; sItems.value = sItems.value.map(x => (x.id === id ? { ...x, qty: x.qty + 1 } : x)); }
  else if (op < 7 && n > 12) { const id = z.getState().items[rnd(n)].id; z.getState().drop(id); nItems.set(nItems.get().filter(x => x.id !== id)); js.set(jItems, js.get(jItems).filter(x => x.id !== id)); v.items.splice(v.items.findIndex(x => x.id === id), 1); sItems.value = sItems.value.filter(x => x.id !== id); }
  else { const c = rnd(30) / 100; z.setState({ coupon: c }); nMeta.setKey("coupon", c); js.set(jCoupon, c); v.coupon = c; batch(() => { sCoupon.value = c; sItems.value = sItems.value.slice(); }); }
  if (i % 500 == 0) { const t = [z.getState().total(), nTotal.get(), js.get(jTotal), v.total, sTotal.value].map(x => x.toFixed(4)); if (t.every(x => x === t[0])) acc += 1000; h = hash(h, t[0] + ":" + snapshot(v).items.length + ":" + nCount.get()); }
}
console.log("notes", notes, "valtio", vnotes, "acc", acc, "hash", h);

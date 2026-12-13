// @vue/reactivity: reactive objects, refs, computed chains, effects with schedulers, watch, effect scopes, shallow / readonly
// variants and collections (Map / Set / arrays) under generated mutations.
import { reactive, ref, computed, effect, watch, effectScope, shallowRef, shallowReactive, readonly, toRefs, toRaw, isReactive, isRef, unref, triggerRef, customRef, markRaw, stop } from "@vue/reactivity";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 129, runs = 0, acc = 0, watched = 0;
for (let round = 0; round < 5; round++) {
  const scope = effectScope();
  const state = reactive({ items: [] as { id: number; name: string; qty: number; price: number; tags: string[] }[], filter: "", taxes: new Map<string, number>([["std", 0.2], ["low", 0.07]]), flags: new Set<string>(), nested: { a: { b: { c: 1 } } }, next: 1 });
  const count = ref(0), rate = ref("std"), shallow = shallowRef({ n: 0 }), sr = shallowReactive({ inner: { v: 1 }, top: 1 }), ro = readonly(state);
  const queue: (() => void)[] = [];
  let debounced = customRef<number>((track, trigger) => { let v = 0; return { get() { track(); return v; }, set(n: number) { v = n; if (n % 3 == 0) trigger(); } }; });
  scope.run(() => {
    const visible = computed(() => state.items.filter(i => i.name.includes(state.filter)));
    const subtotal = computed(() => visible.value.reduce((s, i) => s + i.qty * i.price, 0));
    const total = computed(() => subtotal.value * (1 + (state.taxes.get(rate.value) ?? 0)));
    const label = computed({ get: () => "n=" + count.value, set: (v: string) => { count.value = Number(v.slice(2)); } });
    effect(() => { runs++; h = (Math.imul(h, 31) + Math.round(total.value) + visible.value.length + label.value.length) | 0; });
    const lazy: any = effect(() => { runs++; acc += state.nested.a.b.c + state.flags.size + (state.items[0]?.tags.length ?? 0) + sr.top + shallow.value.n + debounced.value; }, { scheduler: () => { if (queue.length == 0) queue.push(lazy); } });
    watch(() => state.items.length, (n, o) => { watched++; acc += n - (o ?? 0); }, { flush: "sync" } as any);
    watch(count, v => { watched++; if (v % 50 == 0) label.value = "n=" + (v + 1); }, { flush: "sync" } as any);
    watch(() => state.nested, () => { watched++; }, { deep: true, flush: "sync" } as any);
  });
  for (let i = 0; i < 1200; i++) {
    switch (rnd(11)) {
      case 0: case 1: state.items.push({ id: state.next++, name: word(), qty: 1 + rnd(5), price: rnd(1000) / 10, tags: [word()] }); break;
      case 2: if (state.items.length) state.items[rnd(state.items.length)].qty++; break;
      case 3: if (state.items.length > 15) state.items.splice(rnd(state.items.length), 1); break;
      case 4: state.filter = rnd(3) ? "" : word().slice(0, 1); break;
      case 5: count.value++; break;
      case 6: rate.value = rnd(2) ? "std" : "low"; state.taxes.set("low", rnd(10) / 100); break;
      case 7: state.nested.a.b.c += 1; if (rnd(4) == 0) state.nested.a = { b: { c: 0 } }; break;
      case 8: { const f = word(); if (state.flags.has(f)) state.flags.delete(f); else state.flags.add(f); break; }
      case 9: sr.inner.v++; shallow.value.n++; if (rnd(5) == 0) triggerRef(shallow); debounced.value = i; break;
      default: if (state.items.length) { state.items.sort((a, b) => a.price - b.price || a.id - b.id); state.items[0].tags.push(word()); }
    }
    if (i % 16 == 0) { for (const j of queue.splice(0)) j(); }
  }
  const refs = toRefs(state); 
  h = hash(h, JSON.stringify(toRaw(state).items.slice(0, 3)) + isReactive(state.nested) + isRef(refs.filter) + unref(count) + ro.filter + isReactive(markRaw({ a: 1 })) + toRaw(state).flags.size);
  scope.stop();
}
console.log("runs", runs, "watched", watched, "acc", acc, "hash", h);

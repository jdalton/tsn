// @reduxjs/toolkit: configureStore with the default dev middleware (immutability / serializability checks), createSlice
// reducers written with Immer, an entity adapter with memoized selectors, createAction / createReducer and a listener.
import { configureStore, createSlice, createEntityAdapter, createAction, createReducer, createSelector, createListenerMiddleware, type PayloadAction } from "@reduxjs/toolkit";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
type Todo = { id: number; text: string; done: boolean; tags: string[] };
const todos = createEntityAdapter<Todo>({ sortComparer: (a, b) => (a.text < b.text ? -1 : a.text > b.text ? 1 : a.id - b.id) });
const todoSlice = createSlice({
  name: "todos", initialState: todos.getInitialState({ filter: "all" as string }),
  reducers: {
    add: todos.addOne, remove: todos.removeOne, upsert: todos.upsertMany,
    toggle(s, a: PayloadAction<number>) { const t = s.entities[a.payload]; if (t) t.done = !t.done; },
    tag(s, a: PayloadAction<{ id: number; tag: string }>) { const t = s.entities[a.payload.id]; if (t && !t.tags.includes(a.payload.tag)) t.tags.push(a.payload.tag); },
    filter(s, a: PayloadAction<string>) { s.filter = a.payload; },
  },
});
const bump = createAction<number>("counter/bump");
const counter = createReducer({ n: 0, hist: [] as number[] }, (b) => b.addCase(bump, (s, a) => { s.n += a.payload; if (s.hist.length < 5) s.hist.push(a.payload); }).addDefaultCase(() => {}));
const listener = createListenerMiddleware(); let heard = 0;
listener.startListening({ actionCreator: todoSlice.actions.toggle, effect: () => { heard++; } });
const store = configureStore({ reducer: { todos: todoSlice.reducer, counter }, middleware: (gdm) => gdm().prepend(listener.middleware) });
const sel = todos.getSelectors((s: any) => s.todos);
const doneCount = createSelector([sel.selectAll], (all) => all.filter((t) => t.done).length);
const byTag = createSelector([sel.selectAll, (_s: any, tag: string) => tag], (all, tag) => all.filter((t) => t.tags.includes(tag)).map((t) => t.id));
const A = todoSlice.actions; let h = 89, next = 1;
for (let i = 0; i < 3000; i++) {
  switch (rnd(8)) {
    case 0: case 1: store.dispatch(A.add({ id: next++, text: word() + " " + word(), done: false, tags: [] })); break;
    case 2: store.dispatch(A.toggle(1 + rnd(next))); break;
    case 3: store.dispatch(A.tag({ id: 1 + rnd(next), tag: word() })); break;
    case 4: if (rnd(3) == 0) store.dispatch(A.remove(1 + rnd(next))); break;
    case 5: store.dispatch(A.upsert([{ id: 1 + rnd(next), text: word(), done: true, tags: ["up"] }])); break;
    case 6: store.dispatch(bump(rnd(10))); break;
    default: store.dispatch(A.filter(["all", "done", "open"][rnd(3)]));
  }
  const s = store.getState();
  h = (h * 31 + sel.selectTotal(s) * 7 + doneCount(s) + byTag(s, "up").length + s.counter.n) | 0;
  if (i % 300 == 0) console.log(i, sel.selectTotal(s), doneCount(s), byTag(s, words[rnd(words.length)]).join(","), s.todos.filter, JSON.stringify(s.counter.hist), sel.selectIds(s).slice(0, 4).join(","));
}
try { (store.getState().todos as any).filter = "x"; } catch (e: any) { console.log("frozen:", e instanceof TypeError); }
console.log("heard", heard, "hash", h, doneCount.recomputations() > 0);

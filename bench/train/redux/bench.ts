// redux + reselect: a store with combined reducers, middleware and subscriptions driven by generated actions, read through
// memoized selectors (createSelector chains, parametric selectors, recomputation counts).
import { createStore, combineReducers, applyMiddleware, compose, bindActionCreators } from "redux";
import { createSelector, createSelectorCreator, lruMemoize } from "reselect";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type Todo = { id: number; text: string; done: boolean; owner: string; prio: number };
type Action = { type: string; [k: string]: any };
function todos(state: Todo[] = [], a: Action): Todo[] {
  switch (a.type) {
    case "add": return [...state, { id: a.id, text: a.text, done: false, owner: a.owner, prio: a.prio }];
    case "toggle": return state.map((t) => (t.id === a.id ? { ...t, done: !t.done } : t));
    case "remove": return state.filter((t) => t.id !== a.id);
    case "bump": return state.map((t) => (t.owner === a.owner ? { ...t, prio: t.prio + 1 } : t));
    case "trim": return state.length > 150 ? state.slice(state.length - 150) : state;
    default: return state;
  }
}
function filter(state = { owner: "", onlyOpen: false }, a: Action) { return a.type === "filter" ? { owner: a.owner, onlyOpen: a.onlyOpen } : state; }
function stats(state = { actions: 0, byType: {} as { [k: string]: number } }, a: Action) { return { actions: state.actions + 1, byType: { ...state.byType, [a.type]: (state.byType[a.type] ?? 0) + 1 } }; }
let logged = 0, thunks = 0;
const logger = (_api: any) => (next: any) => (a: any) => { logged++; return next(a); };
const thunk = (api: any) => (next: any) => (a: any) => { if (typeof a === "function") { thunks++; return a(api.dispatch, api.getState); } return next(a); };
const store = createStore(combineReducers({ todos, filter, stats }), compose(applyMiddleware(thunk, logger)));
type S = ReturnType<typeof store.getState>;
const selTodos = (s: S) => s.todos, selFilter = (s: S) => s.filter;
const selVisible = createSelector([selTodos, selFilter], (ts, f) => ts.filter((t) => (!f.owner || t.owner === f.owner) && (!f.onlyOpen || !t.done)));
const selSorted = createSelector([selVisible], (ts) => ts.slice().sort((a, b) => b.prio - a.prio || a.id - b.id));
const selSummary = createSelector([selSorted, (s: S) => s.stats.actions], (ts, n) => ({ top: ts.slice(0, 5).map((t) => t.id), open: ts.filter((t) => !t.done).length, n: n >> 6 }));
const selByOwner = createSelectorCreator(lruMemoize, { maxSize: 8 })([selTodos, (_s: S, owner: string) => owner], (ts, owner) => ts.filter((t) => t.owner === owner).length);
const acts = bindActionCreators({ toggle: (id: number) => ({ type: "toggle", id }), remove: (id: number) => ({ type: "remove", id }) }, store.dispatch);
let notified = 0, h = 56, acc = 0, nextId = 1;
const unsub = store.subscribe(() => { notified++; });
for (let i = 0; i < 120000; i++) {
  const s = store.getState(); const k = rnd(12);
  if (k < 4) store.dispatch({ type: "add", id: nextId++, text: word() + " " + word(), owner: word(), prio: rnd(5) });
  else if (k < 6 && s.todos.length) acts.toggle(s.todos[rnd(s.todos.length)].id);
  else if (k == 6 && s.todos.length) acts.remove(s.todos[rnd(s.todos.length)].id);
  else if (k == 7) store.dispatch({ type: "bump", owner: word() });
  else if (k == 8) store.dispatch({ type: "filter", owner: rnd(2) == 0 ? "" : word(), onlyOpen: rnd(2) == 0 });
  else if (k == 9) store.dispatch(((dispatch: any, getState: any) => { if (getState().todos.length > 150) dispatch({ type: "trim" }); }) as any);
  else { const sum = selSummary(store.getState()); acc += sum.open + sum.top.length + selByOwner(store.getState(), words[i % 6]); if (i % 64 == 0) h = hash(h, JSON.stringify(sum)); }
  if (i == 30000) unsub();
}
const fin = store.getState();
console.log("todos", fin.todos.length, "actions", fin.stats.actions, JSON.stringify(Object.entries(fin.stats.byType).filter(([k]) => !k.startsWith("@@"))), "notified", notified, "logged", logged, "thunks", thunks, "acc", acc, "recomputes", selVisible.recomputations(), selSummary.recomputations(), selByOwner.recomputations(), "hash", h);

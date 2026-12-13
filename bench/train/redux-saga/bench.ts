// redux-saga: a root saga forking watchers (takeEvery, takeLatest, take loops), put / select / call / all / race over a
// redux store, channels with buffers, and cancellation; everything synchronous (no delay).
import { createStore, applyMiddleware, combineReducers } from "redux";
import createSagaMiddleware, { channel, buffers } from "redux-saga";
import { take, put, select, call, fork, all, takeEvery, takeLatest, race, cancel, actionChannel } from "redux-saga/effects";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
const log: string[] = [];
function total(s = { n: 0, last: "" }, a: any) { switch (a.type) { case "ADD": return { n: s.n + a.by, last: a.src }; case "SET": return { n: a.n, last: "set" }; default: return s; } }
function names(s: string[] = [], a: any) { return a.type == "NAME" ? (s.length > 30 ? [...s.slice(1), a.name] : [...s, a.name]) : s; }
const double = (x: number) => x * 2;
function* onPing(a: any): any { const n = yield select((s: any) => s.total.n); const d = yield call(double, a.v); yield put({ type: "ADD", by: d % 7, src: "ping" + n % 10 }); }
function* onName(a: any): any { yield put({ type: "NAME", name: a.raw.toUpperCase() }); }
function* counterLoop(): any { while (true) { const a = yield take("TICK"); if (a.v % 13 == 0) { yield put({ type: "SET", n: 0 }); log.push("reset"); } else yield put({ type: "ADD", by: 1, src: "tick" }); } }
function* raced(): any { while (true) { const r = yield race({ a: take("A"), b: take("B") }); log.push(r.a ? "a" : "b"); } }
function* buffered(): any { const ch = yield actionChannel("Q", buffers.sliding(5)); while (true) { const a = yield take(ch); yield put({ type: "ADD", by: a.v, src: "q" }); } }
const chan = channel<any>();
function* chanReader(): any { while (true) { const m = yield take(chan); log.push("c" + m.k); } }
function* root(): any { const t = yield fork(counterLoop); yield all([takeEvery("PING", onPing), takeLatest("RAWNAME", onName), fork(raced), fork(buffered), fork(chanReader), fork(function* (): any { yield take("STOP"); yield cancel(t); log.push("stopped"); })]); }
const saga = createSagaMiddleware();
const store = createStore(combineReducers({ total, names }), applyMiddleware(saga));
saga.run(root);
let h = 103;
for (let i = 0; i < 60000; i++) {
  switch (rnd(7)) { case 0: store.dispatch({ type: "PING", v: rnd(100) }); break; case 1: store.dispatch({ type: "TICK", v: rnd(1000) }); break; case 2: store.dispatch({ type: "RAWNAME", raw: word() }); break; case 3: store.dispatch({ type: rnd(2) ? "A" : "B" }); break; case 4: store.dispatch({ type: "Q", v: rnd(5) }); break; case 5: chan.put({ k: rnd(9) }); break; default: if (i > 50000 && rnd(500) == 0) store.dispatch({ type: "STOP" }); }
  const s: any = store.getState(); h = (h * 31 + s.total.n + s.names.length) | 0;
  if (i % 6000 == 0) console.log(i, JSON.stringify(s.total), s.names.slice(-3).join(","), log.length, log.slice(-4).join(","));
}
console.log("log", log.length, log.filter((x) => x == "reset").length, log.includes("stopped"), "hash", h);

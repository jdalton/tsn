// rxjs: synchronous operator pipelines over generated event streams: map / filter / scan / reduce, buffering and windowing,
// mergeMap / concatMap / switchMap over inner observables, groupBy, combineLatest / zip / merge, subjects, error handling
// (catchError, retry), distinct / pairwise / take-skip families and custom Observables.
import { Observable, Subject, BehaviorSubject, ReplaySubject, from, of, range, merge, zip, combineLatest, concat, EMPTY, throwError, defer } from "rxjs";
import { map, filter, scan, reduce, bufferCount, windowCount, mergeMap, concatMap, switchMap, groupBy, toArray, distinctUntilChanged, distinct, pairwise, take, skip, takeWhile, takeLast,
  catchError, retry, tap, startWith, withLatestFrom, share, finalize, defaultIfEmpty, max, min, count, last, first, mergeAll, expand } from "rxjs/operators";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type Ev = { t: number; user: string; kind: string; amount: number };
function events(n: number): Ev[] { const out: Ev[] = []; for (let i = 0; i < n; i++) out.push({ t: i, user: word(), kind: ["view", "click", "buy", "refund"][rnd(4)], amount: rnd(10000) / 100 }); return out; }
let h = 35, acc = 0, errors = 0, finals = 0;
const add = (v: number) => { acc += v; };
for (let round = 0; round < 120; round++) {
  const evs = events(2000);
  const src = from(evs);
  src.pipe(filter((e) => e.kind == "buy"), map((e) => e.amount), scan((a, v) => a + v, 0), bufferCount(10), map((b) => b[b.length - 1]), takeLast(3), toArray()).subscribe((a) => { h = hash(h, a.map((x) => x.toFixed(2)).join()); });
  src.pipe(groupBy((e) => e.user), mergeMap((g) => g.pipe(reduce((a, e) => a + (e.kind == "refund" ? -e.amount : e.amount), 0), map((total) => g.key + "=" + total.toFixed(1)))), toArray()).subscribe((a) => { h = hash(h, a.sort().join()); });
  src.pipe(windowCount(50), mergeMap((w) => w.pipe(count((e) => e.kind == "click"))), pairwise(), filter(([a, b]) => b > a), count()).subscribe(add);
  src.pipe(map((e) => e.kind), distinctUntilChanged(), skip(5), take(500), count()).subscribe(add);
  src.pipe(concatMap((e) => (e.kind == "view" ? EMPTY : of(e.amount, e.amount * 2))), max()).subscribe(add);
  src.pipe(take(300), switchMap((e) => range(0, 1 + (e.t & 3)).pipe(map((k) => k + e.amount))), last()).subscribe(add);
  src.pipe(distinct((e) => e.user + e.kind), count()).subscribe(add);
  zip(src.pipe(filter((e) => e.kind == "buy")), src.pipe(filter((e) => e.kind == "refund"))).pipe(map(([b, r]) => b.amount - r.amount), takeWhile((d) => d > -90), min(), defaultIfEmpty(0)).subscribe(add);
  const price = new BehaviorSubject(1), qty = new Subject<number>(), log = new ReplaySubject<string>(5);
  const sub = combineLatest([price, qty]).pipe(map(([p, q]) => p * q), tap((v) => log.next("v" + v)), finalize(() => { finals++; })).subscribe(add);
  qty.pipe(withLatestFrom(price), map(([q, p]) => q + p), startWith(0), share()).subscribe(add);
  for (let i = 0; i < 400; i++) { if (i % 3 == 0) price.next(i % 17); qty.next(i % 11); }
  sub.unsubscribe(); qty.complete(); log.subscribe((s) => { h = hash(h, s); });
  let tries = 0;
  defer(() => { tries++; return tries % 3 == 0 ? of(tries) : throwError(() => new Error("fail " + tries)); }).pipe(retry(4), catchError((e: Error) => { errors++; return of(-1); })).subscribe(add);
  from(evs.slice(0, 200)).pipe(map((e) => { if (e.amount > 99.5) throw new Error("big " + e.t); return e.amount; }), catchError((e: Error) => { errors++; h = hash(h, e.message); return of(0); }), reduce((a, v) => a + v, 0)).subscribe(add);
  const custom = new Observable<number>((s) => { for (let i = 0; i < 500 && !s.closed; i++) s.next(i ^ round); s.complete(); return () => { finals++; }; });
  merge(custom, custom.pipe(map((x) => -x)), concat(of(1), of(2))).pipe(first((x) => x > 400 + round, -5)).subscribe(add);
  of(1).pipe(expand((x) => (x < 5000 ? of(x * 2, x * 3) : EMPTY)), count()).subscribe(add);
  from([of(1, 2), of(3), range(4, 20)]).pipe(mergeAll(), toArray()).subscribe((a) => add(a.length));
}
console.log("acc", Math.round(acc * 100) / 100, "errors", errors, "finals", finals, "hash", h);

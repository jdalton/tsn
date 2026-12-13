// Sync yield* MIR inlining (src/mir_yieldstar.rs): normal completion, abrupt .return() / .throw(),
// try/finally (with and without yield/return/throw inside finally), nested yield*, escaped class methods
// with runtime override fallback, recursion, captures, and custom inner iterables.

function log(label: string, v: unknown) {
  console.log(label, typeof v === "object" && v !== null ? JSON.stringify(v) : String(v));
}

// 1. Chained 3-level yield* with return values
function* leaf(n: number): Generator<number, number, number> {
  const a = yield n;
  const b = yield n + 1;
  return (a ?? 0) + (b ?? 0) + n * 10;
}
function* mid(n: number): Generator<number, number, number> {
  const r1 = yield* leaf(n);
  const r2 = yield* leaf(n + 10);
  return r1 + r2;
}
function* topGen(): Generator<number, number, number> {
  const r = yield* mid(1);
  yield r;
  return r + 1;
}
{
  const g = topGen();
  const out: unknown[] = [];
  let s = g.next();
  let inp = 100;
  while (!s.done) {
    out.push(s.value);
    s = g.next(inp++);
  }
  log("1-chain", { out, ret: s.value });
}

// 2. Class methods (escaped receiver like yaml Lexer/Parser) + dynamic method override fallback
const leaked: any[] = [];
class Streamer {
  prefix: string;
  cb?: (s: string) => void;
  constructor(p: string) {
    this.prefix = p;
    leaked.push(this);
  }
  *emitPair(a: string, b: string): Generator<string, number> {
    yield this.prefix + a;
    yield this.prefix + b;
    return a.length + b.length;
  }
  *emitWrap(x: string): Generator<string, number> {
    const n = yield* this.emitPair(x, x.toUpperCase());
    return n * 2;
  }
  *run(items: string[]): Generator<string, number> {
    let total = 0;
    for (const it of items) {
      total += yield* this.emitWrap(it);
    }
    return total;
  }
}
{
  const s1 = new Streamer("a:");
  const g1 = s1.run(["hi", "yo"]);
  const vals1: string[] = [];
  let r1 = g1.next();
  while (!r1.done) {
    vals1.push(r1.value);
    r1 = g1.next();
  }
  log("2-class", { vals1, ret: r1.value });

  // Override emitPair on a single instance: guard must fall back to the overridden generator!
  const s2 = new Streamer("b:");
  (s2 as any).emitPair = function* (a: string, b: string) {
    yield "OVR:" + a + "+" + b;
    return 99;
  };
  const g2 = s2.run(["ok"]);
  const vals2: string[] = [];
  let r2 = g2.next();
  while (!r2.done) {
    vals2.push(r2.value);
    r2 = g2.next();
  }
  log("2-override", { vals2, ret: r2.value });
}

// 3. Outer .return(v) abrupt return cases (ECMA-262 15.5.5)
const trace: string[] = [];
function* innPlain() {
  yield "p1";
  yield "p2";
  return "p-norm";
}
function* innFin() {
  try {
    yield "f1";
    yield "f2";
  } finally {
    trace.push("inn-fin");
  }
  return "f-norm";
}
function* innFinOverride() {
  try {
    yield "o1";
    yield "o2";
  } finally {
    trace.push("inn-fin-ovr");
    return 999;
  }
}
function* innFinThrow() {
  try {
    yield "t1";
  } finally {
    trace.push("inn-fin-throw");
    throw new Error("fin-boom");
  }
}
function* innFinYield() {
  try {
    yield "y1";
  } finally {
    trace.push("inn-fin-yield-before");
    yield "y2-in-fin";
    trace.push("inn-fin-yield-after");
  }
}
function* innFinYieldOverride() {
  try {
    yield "yo1";
  } finally {
    yield "yo2-in-fin";
    return 888;
  }
}
function* innFinYieldCatch() {
  try {
    yield "yc1";
  } finally {
    try {
      yield "yc2-in-fin";
    } catch (e) {
      trace.push("inn-fin-caught:" + e);
      return "fin-recovered";
    }
  }
}

function* outerPlain() {
  try {
    const r = yield* innPlain();
    yield "after:" + r;
    return "outer-done";
  } finally {
    trace.push("outer-fin");
  }
}
function* outerFin() {
  try {
    const r = yield* innFin();
    yield "after:" + r;
    return "outer-done";
  } finally {
    trace.push("outer-fin");
  }
}
function* outerFinOverride() {
  try {
    const r = yield* innFinOverride();
    yield "after:" + r;
    return "outer-done";
  } finally {
    trace.push("outer-fin");
  }
}
function* outerFinThrowCaught() {
  try {
    const r = yield* innFinThrow();
    yield "after:" + r;
  } catch (e: any) {
    trace.push("outer-caught:" + e.message);
    yield "recovered-val";
  } finally {
    trace.push("outer-fin");
  }
  return "outer-ok";
}
function* outerFinThrowUncaught() {
  try {
    yield* innFinThrow();
  } finally {
    trace.push("outer-fin");
  }
}
function* outerFinYield() {
  try {
    const r = yield* innFinYield();
    yield "after:" + r;
    return "outer-done";
  } finally {
    trace.push("outer-fin");
  }
}
function* outerFinYieldOverride() {
  try {
    const r = yield* innFinYieldOverride();
    yield "after:" + r;
    return "outer-done";
  } finally {
    trace.push("outer-fin");
  }
}
function* outerFinYieldCatch() {
  try {
    const r = yield* innFinYieldCatch();
    yield "after:" + r;
    return "outer-done";
  } finally {
    trace.push("outer-fin");
  }
}

{
  // 3a: plain inner + outer.return(5)
  trace.length = 0;
  const g = outerPlain();
  log("3a-1", g.next());
  log("3a-2", g.return(5 as any));
  log("3a-tr", trace);

  // 3b: inner try/finally + outer.return(6)
  trace.length = 0;
  const g2 = outerFin();
  log("3b-1", g2.next());
  log("3b-2", g2.return(6 as any));
  log("3b-tr", trace);

  // 3c: inner finally overrides return value
  trace.length = 0;
  const g3 = outerFinOverride();
  log("3c-1", g3.next());
  log("3c-2", g3.return(7 as any));
  log("3c-tr", trace);

  // 3d-1: inner finally throws, caught by outer
  trace.length = 0;
  const g4 = outerFinThrowCaught();
  log("3d1-1", g4.next());
  log("3d1-2", g4.return(8 as any));
  log("3d1-3", g4.next());
  log("3d1-tr", trace);

  // 3d-2: inner finally throws, uncaught in outer
  trace.length = 0;
  const g5 = outerFinThrowUncaught();
  log("3d2-1", g5.next());
  try {
    g5.return(9 as any);
    log("3d2-err", "no-throw");
  } catch (e: any) {
    log("3d2-err", e.message);
  }
  log("3d2-tr", trace);

  // 3e-1: inner finally yields -> caller resumes with .next() -> outer CONTINUES with 55!
  trace.length = 0;
  const g6 = outerFinYield();
  log("3e1-1", g6.next());
  log("3e1-2", g6.return(55 as any));
  log("3e1-3", g6.next());
  log("3e1-4", g6.next());
  log("3e1-tr", trace);

  // 3e-2: inner finally yields + returns 888 -> caller resumes with .next() -> outer CONTINUES with 888!
  trace.length = 0;
  const g7 = outerFinYieldOverride();
  log("3e2-1", g7.next());
  log("3e2-2", g7.return(55 as any));
  log("3e2-3", g7.next());
  log("3e2-4", g7.next());
  log("3e2-tr", trace);

  // 3e-3: inner finally yields -> caller resumes with .return(77) -> outer RETURNS 77!
  trace.length = 0;
  const g8 = outerFinYield();
  log("3e3-1", g8.next());
  log("3e3-2", g8.return(55 as any));
  log("3e3-3", g8.return(77 as any));
  log("3e3-tr", trace);

  // 3e-4: inner finally yields -> caller resumes with .throw("e") caught in inner finally -> outer CONTINUES!
  trace.length = 0;
  const g9 = outerFinYieldCatch();
  log("3e4-1", g9.next());
  log("3e4-2", g9.return(55 as any));
  log("3e4-3", g9.throw("e"));
  log("3e4-4", g9.next());
  log("3e4-tr", trace);
}

// 4. Outer .throw(e) into inner
function* innCatch() {
  try {
    yield "c1";
    yield "c2";
  } catch (e) {
    trace.push("inn-caught:" + e);
    yield "c-after-catch";
    return "inn-rec";
  } finally {
    trace.push("inn-fin");
  }
  return "inn-norm";
}
function* outerThrowCatch() {
  try {
    const r = yield* innCatch();
    yield "outer-got:" + r;
    return "outer-end";
  } finally {
    trace.push("outer-fin");
  }
}
function* outerThrowUncaughtInInner() {
  try {
    yield* innFin();
  } catch (e) {
    trace.push("outer-caught:" + e);
    yield "outer-rec";
  } finally {
    trace.push("outer-fin");
  }
  return "outer-end";
}
{
  // 4a: caught in inner, continues yielding and returns normally
  trace.length = 0;
  const g = outerThrowCatch();
  log("4a-1", g.next());
  log("4a-2", g.throw("boom"));
  log("4a-3", g.next());
  log("4a-4", g.next());
  log("4a-tr", trace);

  // 4b: uncaught in inner, runs inner finally, caught in outer
  trace.length = 0;
  const g2 = outerThrowUncaughtInInner();
  log("4b-1", g2.next());
  log("4b-2", g2.throw("err2"));
  log("4b-3", g2.next());
  log("4b-tr", trace);
}

// 5. Self-recursive & mutually-recursive generators (must not unroll infinitely)
function* countdown(n: number): Generator<number> {
  if (n <= 0) return;
  yield n;
  yield* countdown(n - 1);
}
function* ping(n: number): Generator<string> {
  if (n <= 0) return;
  yield "ping:" + n;
  yield* pong(n - 1);
}
function* pong(n: number): Generator<string> {
  if (n <= 0) return;
  yield "pong:" + n;
  yield* ping(n - 1);
}
log("5-rec", [...countdown(4)]);
log("5-mut", [...ping(4)]);

// 6. Captures & rest arguments in inlined inner generator
{
  let acc = 10;
  function* innerCap(...xs: number[]): Generator<number, number> {
    for (const x of xs) {
      acc += x;
      yield acc;
    }
    return acc;
  }
  function* outerCap(): Generator<number, number> {
    const r = yield* innerCap(1, 2, 3);
    return r * 2;
  }
  const g = outerCap();
  const vs: number[] = [];
  let s = g.next();
  while (!s.done) {
    vs.push(s.value);
    s = g.next();
  }
  log("6-cap", { vs, ret: s.value, acc });
}

// 7. Inner generator delegates to custom iterable whose .return() throws and is caught in inner
function* innCustom() {
  try {
    yield* {
      [Symbol.iterator]() {
        return {
          next() {
            return { value: "cust1", done: false };
          },
          return(): IteratorReturnResult<any> {
            throw "cust-ret-err";
          },
        };
      },
    };
  } catch (e) {
    return "caught:" + e;
  }
}
function* outerCustom() {
  try {
    const r = yield* innCustom();
    yield "outer-after:" + r;
  } finally {
    trace.push("outer-cust-fin");
  }
}
{
  trace.length = 0;
  const g = outerCustom();
  log("7-1", g.next());
  log("7-2", g.return(42 as any));
  log("7-tr", trace);
}

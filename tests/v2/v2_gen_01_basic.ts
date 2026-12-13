export {};
// generators: next / return / throw, state kept across yields, finally on return
function* count(n: number): Generator<number, string, any> {
  let total = 0;
  for (let i = 0; i < n; i++) {
    const got: any = yield i * 10;
    if (got !== undefined) total += got;
  }
  return "total " + total;
}
const g = count(3);
console.log(g.next(), g.next(5), g.next(7), g.next(1), g.next(), g.next());
function* withFinally(): Generator<number, void, any> {
  try {
    yield 1;
    yield 2;
    yield 3;
  } finally {
    console.log("cleanup");
  }
}
const w = withFinally();
console.log(w.next());
console.log(w.return());
console.log(w.next());
const t = withFinally();
console.log(t.next(), t.next());
try {
  t.throw(new Error("injected"));
} catch (e: any) {
  console.log("rethrown:", e.message);
}
console.log(t.next());
function* catcher(): Generator<string, string, any> {
  while (true) {
    try {
      yield "waiting";
    } catch (e: any) {
      console.log("generator caught", e);
      if (e === "stop") return "stopped";
    }
  }
}
const c = catcher();
console.log(c.next(), c.throw("once"), c.throw("stop"), c.next());
// not started: return / throw complete it
const fresh = count(5);
console.log(fresh.return("early"), fresh.next());
const fresh2 = count(5);
try { fresh2.throw(new TypeError("early")); } catch (e: any) { console.log("early:", e.name, e.message); }
console.log(fresh2.next());
// closures captured by a generator, and a generator expression
function* fib(): Generator<number, void, any> {
  let a = 0, b = 1;
  while (true) {
    yield a;
    const t2 = a + b;
    a = b;
    b = t2;
  }
}
const f = fib();
const out: any[] = [];
for (let i = 0; i < 12; i++) out.push(f.next().value);
console.log(out.join(" "));
let shared = 0;
const gen = function* (step: number): Generator<number, void, any> {
  const bump = () => { shared += step; return shared; };
  yield bump();
  yield bump();
};
const s = gen(5);
console.log(s.next().value, s.next().value, s.next().done, shared);
// re-entrancy
function* selfish(): Generator<number, void, unknown> {
  yield 1;
  try {
    me.next();
  } catch (e: any) {
    console.log(e.name + ": " + e.message);
  }
}
const me = selfish();
me.next();
me.next();

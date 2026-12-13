// Sync yield* MIR inlining soundness: patching Generator.prototype.next / return / throw
// (via direct assignment AND Object.defineProperty) must fall back to the protocol and match Node 24.

const gp = Object.getPrototypeOf(function* () {}).prototype;
const origNext = gp.next;
const origReturn = gp.return;
const origThrow = gp.throw;

function* inner(): Generator<number, number> {
  yield 1;
  yield 2;
  return 3;
}
function* outer(): Generator<number, number> {
  const r = yield* inner();
  return r + 100;
}

// 1. Patch Generator.prototype.next via assignment
{
  let calls = 0;
  gp.next = function (this: any, ...args: any[]) {
    calls++;
    return origNext.apply(this, args);
  };
  const g = outer();
  const vals: number[] = [];
  let s = g.next();
  while (!s.done) {
    vals.push(s.value);
    s = g.next();
  }
  gp.next = origNext;
  console.log("patch-next", JSON.stringify({ vals, ret: s.value, calls }));
}

// 2. Patch Generator.prototype.return via Object.defineProperty
{
  let retSeen = 0;
  Object.defineProperty(gp, "return", {
    value: function (this: any, v: any) {
      retSeen++;
      return origReturn.call(this, v);
    },
    writable: true,
    configurable: true,
  });
  const g = outer();
  const s1 = g.next();
  const s2 = g.return(55);
  Object.defineProperty(gp, "return", { value: origReturn, writable: true, configurable: true });
  console.log("patch-return", JSON.stringify({ s1, s2, retSeen }));
}

// 3. Patch Generator.prototype.throw via assignment
{
  let throwSeen = 0;
  gp.throw = function (this: any, e: any) {
    throwSeen++;
    return origThrow.call(this, e);
  };
  function* innCatch() {
    try {
      yield 10;
    } catch (e) {
      return "caught:" + e;
    }
    return "none";
  }
  function* outCatch() {
    return yield* innCatch();
  }
  const g = outCatch();
  const s1 = g.next();
  const s2 = g.throw("err");
  gp.throw = origThrow;
  console.log("patch-throw", JSON.stringify({ s1, s2, throwSeen }));
}

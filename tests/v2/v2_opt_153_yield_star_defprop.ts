// Sync yield* MIR inlining runtime guard: patching Generator.prototype via Object.defineProperty
// (leaves compile-time gen_proto_intact=true under opt seal, so tsn2_gen_proto_plain() runtime guard
// must detect the patch and fall back to the protocol, then resume fast path once restored).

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

// Fast path before any patch
{
  const g = outer();
  const vs: number[] = [];
  let s = g.next();
  while (!s.done) {
    vs.push(s.value);
    s = g.next();
  }
  console.log("before", JSON.stringify({ vs, ret: s.value }));
}

// Patch next via Object.defineProperty (in-place value change)
{
  let calls = 0;
  Object.defineProperty(gp, "next", {
    value: function (this: any, ...args: any[]) {
      calls++;
      return origNext.apply(this, args);
    },
    writable: true,
    configurable: true,
  });
  const g = outer();
  const vs: number[] = [];
  let s = g.next();
  while (!s.done) {
    vs.push(s.value);
    s = g.next();
  }
  Object.defineProperty(gp, "next", { value: origNext, writable: true, configurable: true });
  console.log("defprop-next", JSON.stringify({ vs, ret: s.value, calls }));
}

// Patch return via Object.defineProperty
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
  console.log("defprop-return", JSON.stringify({ s1, s2, retSeen }));
}

// Patch throw via Object.defineProperty
{
  let throwSeen = 0;
  Object.defineProperty(gp, "throw", {
    value: function (this: any, e: any) {
      throwSeen++;
      return origThrow.call(this, e);
    },
    writable: true,
    configurable: true,
  });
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
  Object.defineProperty(gp, "throw", { value: origThrow, writable: true, configurable: true });
  console.log("defprop-throw", JSON.stringify({ s1, s2, throwSeen }));
}

// Restored fast path
{
  const g = outer();
  const vs: number[] = [];
  let s = g.next();
  while (!s.done) {
    vs.push(s.value);
    s = g.next();
  }
  console.log("after", JSON.stringify({ vs, ret: s.value }));
}

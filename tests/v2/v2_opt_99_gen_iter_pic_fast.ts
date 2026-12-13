// Regression test for generator for..of fast path, instanceof cache, PIC hot-shape promotion, and Error.stack.
function* range(n: number) {
  for (let i = 0; i < n; i++) yield i;
}

function* withFinally(log: string[]) {
  try {
    yield 1;
    yield 2;
    yield 3;
  } finally {
    log.push("finally");
  }
}

// 1. Normal + nested generator for..of
let sum = 0;
for (const x of range(5)) {
  for (const y of range(3)) sum += x * 10 + y;
}
console.log("nested_sum", sum);

// 2. Early break triggers IteratorClose -> finally
const flog: string[] = [];
for (const x of withFinally(flog)) {
  flog.push("v:" + x);
  if (x === 2) break;
}
console.log("early_break", flog.join(","));

// 3. Re-entrant generator throws TypeError
let reentErr = "";
function* reent() {
  yield 1;
}
const gReent: any = (function* () {
  for (const _ of gReent) {
    // unreachable
  }
  yield 1;
})();
try {
  for (const _ of gReent) {}
} catch (e: any) {
  reentErr = e.name;
}
console.log("reent", reentErr);

// 4. Completed generator reuse
const gOnce = range(2);
const r1: number[] = [];
const r2: number[] = [];
for (const v of gOnce) r1.push(v);
for (const v of gOnce) r2.push(v);
console.log("reuse", r1.join(","), "|", r2.length);

// 5. Own `next` / `return` / `Symbol.iterator` on a generator instance (bypasses TSN2_IT_GEN fast path cleanly)
const gOwn: any = range(3);
let ownI = 0;
gOwn.next = () => (ownI < 2 ? { value: 50 + ownI++, done: false } : { value: undefined, done: true });
const ownOut: any[] = [];
for (const v of gOwn) ownOut.push(v);
console.log("own_next", ownOut.join(","));

const gOwnRet: any = withFinally([]);
let ownRetCalled = 0;
gOwnRet.return = () => {
  ownRetCalled++;
  return { value: undefined, done: true };
};
const ownRetOut: any[] = [];
for (const v of gOwnRet) {
  ownRetOut.push(v);
  break;
}
console.log("own_return", ownRetCalled, ownRetOut.join(","));

const gOwnIter: any = range(5);
gOwnIter[Symbol.iterator] = () => {
  let i = 0;
  return {
    next() {
      return i < 2 ? { value: "s" + i++, done: false } : { value: undefined, done: true };
    },
  };
};
const symOut: any[] = [];
for (const v of gOwnIter) symOut.push(v);
console.log("own_symiter", symOut.join(","));

// 6. instanceof fast path + cache invalidation
class Base {}
class Mid extends Base {}
class Leaf extends Mid {}
class Other {}
const lf = new Leaf();
const ot = new Other();
console.log(
  "inst_basic",
  lf instanceof Leaf,
  lf instanceof Mid,
  lf instanceof Base,
  lf instanceof Other,
  ot instanceof Base,
  (null as any) instanceof Base,
  (42 as any) instanceof Base,
);

// 6b. setPrototypeOf invalidates instanceof cache
const dyn = Object.create(Base.prototype);
console.log("inst_mut_before", dyn instanceof Base, dyn instanceof Other);
Object.setPrototypeOf(dyn, Other.prototype);
console.log("inst_mut_after", dyn instanceof Base, dyn instanceof Other);

// 6c. Constructor.prototype reassignment invalidates instanceof cache
function DynCtor() {}
const dInst = new (DynCtor as any)();
console.log("inst_ctor_before", dInst instanceof (DynCtor as any));
DynCtor.prototype = {};
console.log("inst_ctor_after", dInst instanceof (DynCtor as any));

// 6d. Symbol.hasInstance override
class CustomHas {
  static [Symbol.hasInstance](x: any) {
    return x && x.tag === "magic";
  }
}
console.log("inst_sym", ({ tag: "magic" } as any) instanceof CustomHas, ({ tag: "no" } as any) instanceof CustomHas);

// 7. Polymorphic PIC (6 shapes, shifting dominant shape) + overflow slots
function readX(o: any): number {
  return o.x;
}
const shapes: any[] = [
  { x: 1 },
  { a: 1, x: 2 },
  { a: 1, b: 2, x: 3 },
  { a: 1, b: 2, c: 3, x: 4 },
  { a: 1, b: 2, c: 3, d: 4, x: 5 },
  { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, x: 6 },
];
let picSum = 0;
for (let i = 0; i < 200; i++) picSum += readX(shapes[i % 6]);
for (let i = 0; i < 200; i++) picSum += readX(shapes[5]); // promote overflow/x-row shape to e[0]
for (let i = 0; i < 200; i++) picSum += readX(shapes[4]); // promote another x-row shape
console.log("pic_sum", picSum);

// 8. Error.stack under frame-pointer unwinding + stackTraceLimit
function stackHelper(): string {
  return new Error("boom").stack || "";
}
const st1 = stackHelper();
console.log("err_has_helper", st1.includes("stackHelper"), st1.includes("boom"));
const prevLim = (Error as any).stackTraceLimit;
(Error as any).stackTraceLimit = 0;
const st0 = stackHelper();
(Error as any).stackTraceLimit = prevLim;
console.log("err_lim0", !st0.includes("stackHelper"), st0.includes("boom"));

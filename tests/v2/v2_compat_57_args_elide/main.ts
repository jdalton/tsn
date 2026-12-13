// Non-escaping read-only `arguments` elision (`Prim::ArgsLen`, `Prim::ArgElem`, `Prim::ApplyArgs`, `Prim::ApplyArgsM`),
// sloppy-mode mapped `arguments` linkage (`Prim::MapArg`), `tsn2_fnproto_apply` fast path on `TSN2_K_ARGS`, and
// `tsn2_this_arr_ro` index reads.
// @ts-ignore
import sloppy from "sloppyargs";

// 1. Sloppy mode parameter <-> arguments[i] linkage
const sAny: any = sloppy;
console.log("mutSimple2", JSON.stringify(sAny.mutSimple(1, 2)));
console.log("mutSimple1", JSON.stringify(sAny.mutSimple(5)));
console.log("mutArgs2", JSON.stringify(sAny.mutArgs(1, 2)));
console.log("mutArgs1", JSON.stringify(sAny.mutArgs(5)));
console.log("mutForms", JSON.stringify(sAny.mutForms(10, 20, 30, 40)));
console.log("mutVarShadow", JSON.stringify(sAny.mutVarShadow(11)));
console.log("mutFnHoist", JSON.stringify(sAny.mutFnHoist(11)), JSON.stringify(sAny.mutFnHoist()));
console.log("unmap", JSON.stringify(sAny.unmapDeleteAndDefine(10, 20)));
console.log("strictInCjs", JSON.stringify(sAny.strictUnmapped(1, 2)));

// 2. Sloppy read-only elided forwarding (0, 2, 4, and 20 args > 16 stack buffer)
const ctx = { tag: "T" };
console.log("sloppyFwd0", JSON.stringify(sAny.sloppyForward.call(ctx)));
console.log("sloppyFwd4", JSON.stringify(sAny.sloppyForward.call(ctx, 1, 2, 3, 4)));
const twenty = Array.from({ length: 20 }, (_, i) => i + 1);
console.log("sloppyFwd20", JSON.stringify(sAny.sloppyForward.apply(ctx, twenty)));

// 3. Strict mode elided `arguments.length` and `arguments[k]` edge cases
function readIdx(k: any, ..._unused: any[]) {
  // note: test without rest param below!
  return k;
}
void readIdx;

function strictAt(a?: any, b?: any) {
  void a;
  void b;
  const out: any[] = [arguments.length, arguments[0], arguments[1], arguments[2], arguments[-1], arguments[-0 as number], (arguments as any)["length"]];
  return out;
}
console.log("strictAt", JSON.stringify((strictAt as any)(10, 20)));

function strictDynKey(idx: any) {
  return (arguments as any)[idx];
}
console.log("dyn0", (strictDynKey as any)("1", "second"));
console.log("dynNeg", (strictDynKey as any)(-1, "second"));
console.log("dynLen", (strictDynKey as any)("length", "a", "b"));
try {
  (strictDynKey as any)("callee");
  console.log("callee: no throw");
} catch (e) {
  console.log("callee:", e instanceof TypeError);
}

// Inherited indexed property on Object.prototype when out of bounds
(Object.prototype as any)[4] = "fromObjProto";
try {
  console.log("oobProto", (strictDynKey as any)(4, "a", "b"));
} finally {
  delete (Object.prototype as any)[4];
}
console.log("oobClean", (strictDynKey as any)(4, "a", "b"));

// 4. Strict parameter mutation stays unmapped when arguments is elided
function strictParamMut(a: number) {
  a = 500;
  return [a, arguments[0], arguments.length];
}
console.log("strictParamMut", JSON.stringify((strictParamMut as any)(7, 8)));

// 5. `fn.apply(this, arguments)` and `obj.m.apply(ctx, arguments)` edge cases
function targetSum(this: any) {
  let acc = 0;
  for (let i = 0; i < arguments.length; i++) acc += arguments[i];
  return `${this?.name ?? "nil"}:${arguments.length}:${acc}`;
}

function forwardPlain(this: any) {
  return targetSum.apply(this, arguments as any);
}
console.log("fwdPlain0", (forwardPlain as any).call({ name: "P" }));
console.log("fwdPlain5", (forwardPlain as any).call({ name: "P" }, 1, 2, 3, 4, 5));
console.log("fwdPlain20", (forwardPlain as any).apply({ name: "P" }, twenty));

// Overridden `.apply` on function and `.apply` method on plain object
const customFn: any = function () {
  return "wrong";
};
customFn.apply = function (t: any, xs: any) {
  return `overridden:${t.v}:${xs.length}:${xs[1]}`;
};
const customObj = {
  prefix: "obj",
  apply(t: any, xs: any) {
    return `${this.prefix}:${t.v}:${xs.length}:${xs[0]}`;
  },
};
function forwardCustom(which: boolean, _x?: number, _y?: number) {
  if (which) return customFn.apply({ v: 1 }, arguments);
  return (customObj as any).apply({ v: 2 }, arguments);
}
console.log("customFn", forwardCustom(true, 10, 20));
console.log("customObj", forwardCustom(false, 30, 40));

// Evaluation order: nullish callee fails on `.apply` lookup before `thisArg` expression runs
let sideEffect = 0;
function forwardNullCallee(fn: any) {
  return fn.apply((sideEffect++, { v: 1 }), arguments);
}
try {
  forwardNullCallee(null);
} catch (e) {
  console.log("nullCallee", e instanceof TypeError, sideEffect);
}

// 6. Materialized `TSN2_K_ARGS` passed to `Function.prototype.apply` (both clean and mutated) & `Array.prototype.slice/join`
function materializedApply(mutate: boolean) {
  const args: any = arguments;
  if (mutate) {
    args[1] = 100;
  }
  const sliced = Array.prototype.slice.call(args, 1);
  const joined = Array.prototype.join.call(args, "|");
  return [targetSum.apply({ name: "M" }, args), sliced, joined];
}
console.log("matClean", JSON.stringify((materializedApply as any)(false, 2, 3, 4)));
console.log("matMut", JSON.stringify((materializedApply as any)(true, 2, 3, 4)));

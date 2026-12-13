// Test try/catch/finally execution order: print the order of entry, throw, catch and cleanup, and count the cleanups.
let step = 0;
const order: string[] = [];

function mark(tag: string): void {
  step++;
  order.push(tag);
  console.log("step", step, tag);
}

function deal(id: number, fail: boolean): number {
  mark("try:" + id);
  try {
    if (fail) {
      throw new Error("deal failed " + id);
    }
    mark("ok:" + id);
    return id * 10;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    mark("catch:" + msg);
    return -1;
  } finally {
    mark("finally:" + id);
  }
}

function nested(fail: boolean): string {
  try {
    try {
      if (fail) throw new Error("inner");
      mark("inner-ok");
      return "inner-ok";
    } finally {
      mark("inner-finally");
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    mark("outer-catch:" + msg);
    return "outer";
  } finally {
    mark("outer-finally");
  }
}

let ok = 0;
let failed = 0;
let returned = 0;
for (let i = 0; i < 6; i++) {
  const r = deal(i, i % 3 === 1);
  returned += r;
  if (r < 0) failed++;
  else ok++;
}
const n1 = nested(true);
const n2 = nested(false);
console.log("order", order.join(">"));
console.log("ok", ok, "failed", failed, "returned", returned);
console.log("nested", n1, n2, "steps", step);
console.log("orderLength", order.length, "allHandled", step === order.length);

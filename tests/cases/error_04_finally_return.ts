// Test console.log and return in finally: observe that the return value is fixed before finally, and that a return in finally overrides the result.
function cleanupAndReturn(flag: boolean): number {
  let local = 1;
  try {
    if (flag) throw new Error("boom in try");
    local = 2;
    return local;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.log("catch", flag, msg);
    local = 3;
    return local;
  } finally {
    local = 4;
    console.log("finally log", flag, local);
  }
}

function overrideByFinally(flag: boolean): string {
  try {
    if (flag) throw new Error("swallowed by finally");
    return "try-value";
  } finally {
    if (flag) return "finally-value";
    console.log("finally keep", flag);
  }
}

function rethrowWithLog(id: number): number {
  try {
    throw new Error("bad id " + id);
  } finally {
    console.log("cleanup id", id);
  }
}

let sum = 0;
let overridden = 0;
let rethrows = 0;
let caught = 0;
for (let i = 0; i < 8; i++) {
  const flag = i % 2 === 0;
  sum += cleanupAndReturn(flag);
  if (overrideByFinally(flag) === "finally-value") overridden++;
  try {
    sum += rethrowWithLog(i);
  } catch (e) {
    caught++;
    rethrows++;
    if (i === 0) {
      const msg = e instanceof Error ? e.message : String(e);
      console.log("rethrow message", msg);
    }
  }
}
console.log("sum", sum, "overridden", overridden, "rethrows", rethrows);
console.log("caught", caught, "allHandled", caught === 8);

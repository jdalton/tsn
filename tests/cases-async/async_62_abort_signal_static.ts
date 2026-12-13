// AbortSignal's static methods: abort(reason), timeout(milliseconds), any([...]). The timeout timer does not keep the program alive.
function describe(e: unknown): string {
  if (e instanceof DOMException) return "DOMException " + e.name + ": " + e.message;
  if (e instanceof Error) return e.name + ": " + e.message;
  return typeof e + " " + String(e);
}

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

// A cancelable wait
function wait(ms: number, signal: AbortSignal): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(() => resolve("waited " + ms), ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

async function attempt(label: string, ms: number, signal: AbortSignal): Promise<void> {
  try {
    console.log(label, await wait(ms, signal));
  } catch (e) {
    console.log(label, "aborted:", describe(e));
  }
}

async function main(): Promise<void> {
  const a = AbortSignal.abort();
  console.log(a.aborted, describe(a.reason));
  const b = AbortSignal.abort("why");
  console.log(b.aborted, describe(b.reason));
  const err = new TypeError("custom");
  const c = AbortSignal.abort(err);
  console.log(c.aborted, c.reason === err);
  // An already-aborted signal: listeners registered afterwards are not invoked
  let called = 0;
  a.addEventListener("abort", () => called++);
  console.log(called);
  try {
    b.throwIfAborted();
  } catch (e) {
    console.log("threw", describe(e));
  }

  await attempt("timeout wins", 200, AbortSignal.timeout(20));
  await attempt("work wins", 10, AbortSignal.timeout(200));
  await attempt("already aborted", 10, a);

  const t = AbortSignal.timeout(30);
  const order: string[] = [];
  t.addEventListener("abort", () => order.push("timeout(30)"));
  setTimeout(() => order.push("timer(20)"), 20);
  setTimeout(() => order.push("timer(40)"), 40);
  console.log(t.aborted);
  await sleep(60);
  console.log(t.aborted, order.join(" < "), describe(t.reason));

  // any: follows whichever aborts first
  const c1 = new AbortController();
  const any1 = AbortSignal.any([c1.signal, AbortSignal.timeout(1000)]);
  let fired = 0;
  any1.addEventListener("abort", () => fired++);
  console.log(any1.aborted);
  c1.abort(new Error("manual"));
  console.log(any1.aborted, describe(any1.reason), fired);
  c1.abort(); // The second time has no effect
  console.log(fired);

  const c2 = new AbortController();
  await attempt("any timeout", 200, AbortSignal.any([c2.signal, AbortSignal.timeout(15)]));
  console.log(c2.signal.aborted);
  const any3 = AbortSignal.any([AbortSignal.timeout(1000), b, c]);
  console.log(any3.aborted, describe(any3.reason));
  const any4 = AbortSignal.any([]);
  console.log(any4.aborted);

  // A timeout with 1 second left does not keep the program alive: the program ends here
  const far = AbortSignal.timeout(5000);
  console.log("end", far.aborted);
}

main();

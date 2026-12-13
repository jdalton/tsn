// AbortSignal.timeout / AbortSignal.abort / AbortSignal.any combined with fetch.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

function describe(e: unknown): string {
  if (e instanceof DOMException) return "DOMException " + e.name + ": " + e.message;
  if (e instanceof Error) return "Error " + e.name + ": " + e.message;
  return typeof e + " " + String(e);
}

async function attempt(label: string, url: string, signal: AbortSignal): Promise<void> {
  try {
    const res = await fetch(url, { signal });
    console.log(label, "ok", res.status, await res.text());
  } catch (e) {
    console.log(label, "failed", describe(e), signal.aborted);
  }
}

async function main(): Promise<void> {
  // Timeout: the server never replies.
  await attempt("timeout", base + "/hang", AbortSignal.timeout(60));
  // In time: the timeout timer has not fired yet, and the program is not kept alive by it.
  await attempt("in time", base + "/status/200?body=quick", AbortSignal.timeout(60000));
  // Already cancelled from the start.
  await attempt("aborted", base + "/echo", AbortSignal.abort());
  await attempt("aborted with reason", base + "/echo", AbortSignal.abort(new Error("不用发了")));
  await attempt("aborted with string", base + "/echo", AbortSignal.abort("stop"));

  // any: whichever comes first, manual cancel or timeout.
  const c1 = new AbortController();
  setTimeout(() => c1.abort(), 30);
  await attempt("any: manual first", base + "/hang", AbortSignal.any([c1.signal, AbortSignal.timeout(5000)]));
  const c2 = new AbortController();
  await attempt("any: timeout first", base + "/hang", AbortSignal.any([c2.signal, AbortSignal.timeout(40)]));
  console.log(c2.signal.aborted);
  const c3 = new AbortController();
  c3.abort(new RangeError("早就取消了"));
  const any3 = AbortSignal.any([AbortSignal.timeout(5000), c3.signal]);
  console.log(any3.aborted, describe(any3.reason));
  await attempt("any: already aborted", base + "/echo", any3);

  // The timeout happens while reading the body.
  const res = await fetch(base + "/hang-body", { signal: AbortSignal.timeout(80) });
  console.log(res.status);
  try {
    await res.text();
    console.log("no error?");
  } catch (e) {
    console.log("body", describe(e));
  }

  // The signal's own state.
  const t = AbortSignal.timeout(20);
  console.log(t.aborted);
  t.addEventListener("abort", () => console.log("timeout fired", t.aborted, describe(t.reason)));
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 60);
  });
  console.log("end");
}

main();

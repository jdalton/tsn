// The signal was already cancelled before sending: fetch rejects directly with signal.reason and sends nothing.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

function describe(e: unknown): string {
  if (e instanceof DOMException) return "DOMException " + e.name + ": " + e.message;
  if (e instanceof Error) return "Error " + e.name + ": " + e.message;
  if (typeof e === "string") return "string " + e;
  return "other";
}

async function main(): Promise<void> {
  const c1 = new AbortController();
  c1.abort();
  try {
    await fetch(base + "/echo", { signal: c1.signal });
    console.log("no error?");
  } catch (e) {
    console.log(describe(e), e === c1.signal.reason);
  }

  const c2 = new AbortController();
  const reason = new Error("自己给的原因");
  c2.abort(reason);
  try {
    await fetch(base + "/echo", { signal: c2.signal });
    console.log("no error?");
  } catch (e) {
    console.log(describe(e), e === reason);
  }

  const c3 = new AbortController();
  c3.abort("just a string");
  try {
    await fetch(base + "/echo", { signal: c3.signal });
    console.log("no error?");
  } catch (e) {
    console.log(describe(e));
  }

  // An uncancelled signal is harmless; signal can also be null.
  const c4 = new AbortController();
  const ok = await fetch(base + "/status/200?body=fine", { signal: c4.signal });
  console.log(ok.status, await ok.text());
  c4.abort(); // The request is already done, so cancelling has no effect.
  const ok2 = await fetch(base + "/status/200?body=null-signal", { signal: null });
  console.log(await ok2.text());
}

main();

// The server never replies: use a timer plus AbortController for a timeout.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function withTimeout(url: string, ms: number): Promise<string> {
  const controller = new AbortController();
  // Cancel when the time is up; if the request finishes first, this cancellation affects nothing.
  setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const text = await res.text();
    return "ok " + res.status + " " + text;
  } catch (e) {
    const err = e as Error;
    return "failed " + err.name + ": " + err.message;
  }
}

async function main(): Promise<void> {
  console.log(await withTimeout(base + "/hang", 80));
  // Requests that finish in time are unaffected.
  console.log(await withTimeout(base + "/status/200?body=quick", 300));
  // The cancellation reason is one you provide.
  const c = new AbortController();
  setTimeout(() => c.abort(new RangeError("too slow")), 30);
  try {
    await fetch(base + "/hang", { signal: c.signal });
  } catch (e) {
    console.log(e instanceof RangeError, (e as Error).message);
  }
  // One signal governs two requests: they are cancelled together.
  const both = new AbortController();
  setTimeout(() => both.abort(), 30);
  const results = await Promise.allSettled([fetch(base + "/hang", { signal: both.signal }), fetch(base + "/hang", { signal: both.signal })]);
  for (const r of results) console.log(r.status, r.status === "rejected" ? (r.reason as Error).name : "");
}

main();

// Cancelling after the headers have arrived and half the body is received: text() and read() reject with signal.reason.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const c1 = new AbortController();
  const r1 = await fetch(base + "/hang-body", { signal: c1.signal });
  console.log(r1.status, r1.ok);
  setTimeout(() => c1.abort(), 40);
  try {
    await r1.text();
    console.log("no error?");
  } catch (e) {
    console.log((e as Error).name, (e as Error).message, r1.bodyUsed);
  }

  const c2 = new AbortController();
  const r2 = await fetch(base + "/hang-body", { signal: c2.signal });
  const reader = r2.body!.getReader();
  const first = await reader.read();
  console.log(first.done, first.value === undefined ? "" : new TextDecoder().decode(first.value).trim());
  setTimeout(() => c2.abort("stop reading"), 40);
  try {
    await reader.read();
    console.log("no error?");
  } catch (e) {
    console.log(typeof e, e === "stop reading");
  }

  // A slowly sent body, cancelled after two chunks are received.
  const c3 = new AbortController();
  const r3 = await fetch(base + "/slow?n=50&ms=20", { signal: c3.signal });
  const rd3 = r3.body!.getReader();
  let seen = "";
  let aborted = false;
  try {
    for (;;) {
      const { done, value } = await rd3.read();
      if (done) break;
      seen += new TextDecoder().decode(value);
      if (!aborted && seen.includes("chunk-2")) {
        aborted = true;
        c3.abort();
      }
    }
    console.log("finished?");
  } catch (e) {
    console.log((e as Error).name, seen.startsWith("chunk-0\nchunk-1\nchunk-2"), seen.includes("chunk-40"));
  }

  // Without a signal, calling reader.cancel() directly: the next read() is done.
  const r4 = await fetch(base + "/slow?n=50&ms=20");
  const rd4 = r4.body!.getReader();
  await rd4.read();
  await rd4.cancel();
  const after = await rd4.read();
  console.log(after.done, after.value === undefined);
}

main();

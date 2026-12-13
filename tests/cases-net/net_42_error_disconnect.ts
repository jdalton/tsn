// The server disconnects midway: disconnecting before sending response headers is "fetch failed"; disconnecting after half the body is received is "terminated".
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

function describe(e: unknown): string {
  if (!(e instanceof Error)) return "not an error";
  const cause = e.cause;
  const c = cause instanceof Error ? cause.name + ": " + cause.message + " [" + ((cause as NodeJS.ErrnoException).code ?? "") + "]" : "no cause";
  return (e instanceof TypeError) + " " + e.name + ": " + e.message + " / " + c;
}

async function main(): Promise<void> {
  try {
    await fetch(base + "/drop-early");
    console.log("no error?");
  } catch (e) {
    console.log("drop-early:", describe(e));
  }

  const res = await fetch(base + "/drop");
  console.log(res.status, res.ok, res.headers.get("content-length"));
  try {
    await res.text();
    console.log("no error?");
  } catch (e) {
    console.log("drop text:", describe(e));
  }

  const r2 = await fetch(base + "/drop");
  const reader = r2.body!.getReader();
  let got = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      got += new TextDecoder().decode(value);
    }
    console.log("no error?");
  } catch (e) {
    console.log("drop read:", got.trim(), "/", describe(e));
  }
  // Reading again afterward: still the same error.
  try {
    await reader.read();
    console.log("no error?");
  } catch (e) {
    console.log("again:", (e as Error).message);
  }

  // After a disconnect, new requests work normally (the bad connection in the pool is not reused).
  for (let i = 0; i < 3; i++) {
    const ok = await fetch(base + "/status/200?body=round-" + i);
    console.log(await ok.text());
  }
}

main();

// The body can be read only once: reading again is a TypeError; bodyUsed changes accordingly.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function attempt(label: string, f: () => Promise<string>): Promise<void> {
  try {
    const v = await f();
    console.log(label, "ok", v.length);
  } catch (e) {
    console.log(label, "threw", e instanceof TypeError, (e as Error).message);
  }
}

async function main(): Promise<void> {
  const res = await fetch(base + "/status/200?body=hello");
  console.log(res.bodyUsed);
  await attempt("first text", () => res.text());
  console.log(res.bodyUsed);
  await attempt("second text", () => res.text());
  await attempt("json after text", async () => JSON.stringify(await res.json()));

  // After reading halfway (once you've taken a reader), text() also fails.
  const r2 = await fetch(base + "/status/200?body=hello");
  const reader = r2.body!.getReader();
  console.log(r2.bodyUsed, r2.body!.locked);
  await attempt("text after getReader", () => r2.text());
  const first = await reader.read();
  console.log(first.done, first.value === undefined ? -1 : first.value.length);
  const second = await reader.read();
  console.log(second.done, second.value === undefined);
  const third = await reader.read();
  console.log(third.done, third.value === undefined);

  // A response with no body: text() gives an empty string, and bodyUsed stays false.
  const r3 = await fetch(base + "/status/204");
  console.log(r3.body === null, r3.bodyUsed, JSON.stringify(await r3.text()), r3.bodyUsed);
}

main();

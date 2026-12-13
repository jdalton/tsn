// for await (const chunk of res.body): receive chunk by chunk; after a mid-stream break the body counts as used and the rest is discarded; works for both network and self-made responses.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const res = await fetch(base + "/slow?n=4&ms=5");
  let chunks = 0;
  let bytes = 0;
  const decoder = new TextDecoder();
  let text = "";
  for await (const chunk of res.body!) {
    chunks++;
    bytes += chunk.length;
    text += decoder.decode(chunk, { stream: true });
  }
  text += decoder.decode();
  console.log(chunks >= 1, bytes, text.split("\n").length, res.bodyUsed, res.body!.locked);

  // Break after reading the first chunk: reading the body again afterward errors.
  const r2 = await fetch(base + "/slow?n=5&ms=20");
  for await (const chunk of r2.body!) {
    console.log("first", chunk.length > 0);
    break;
  }
  console.log(r2.bodyUsed, r2.body!.locked);
  try {
    await r2.text();
  } catch (e) {
    console.log("after break", (e as Error).name, (e as Error).message);
  }

  // A self-made Response.
  const own = new Response("abc");
  for await (const c of own.body!) console.log("own", c.length, c[0]);

  // Splitting by lines as it arrives, like SSE.
  const sse = await fetch(base + "/sse?n=3&ms=2");
  let pending = "";
  const events: string[] = [];
  const dec = new TextDecoder();
  for await (const chunk of sse.body!) {
    pending += dec.decode(chunk, { stream: true });
    const lines = pending.split("\n");
    pending = lines.pop() ?? "";
    for (const l of lines) if (l.startsWith("data: ")) events.push(l.slice(6));
  }
  console.log(events.length, events[events.length - 1]);
}

main();

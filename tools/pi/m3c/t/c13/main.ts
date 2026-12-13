// new ReadableStream({ start, pull, cancel }): a stream the program feeds (a test's fake fetch answering with a streamed body;
// openai's npm case), read through a reader, a Response, and for await.
function chunks(text: string): Uint8Array[] {
  const bytes = new TextEncoder().encode(text);
  const cut = new TextEncoder().encode(text.slice(0, text.indexOf("你"))).length + 1; // inside a multi-byte character
  return [bytes.slice(0, 3), bytes.slice(3, cut), bytes.slice(cut)];
}
function pulled(text: string): ReadableStream<Uint8Array> {
  const parts = chunks(text);
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < parts.length) controller.enqueue(parts[i++]);
      else controller.close();
    },
  });
}
async function main(): Promise<void> {
  const reader = pulled("hello 你好 world").getReader();
  for (;;) {
    const r = await reader.read();
    if (r.done) break;
    console.log("chunk", r.value.length);
  }
  const res = new Response(pulled("data: 你好\n\n"), { status: 200, headers: { "content-type": "text/event-stream" } });
  console.log(res.status, res.headers.get("content-type"), JSON.stringify(await res.text()), res.bodyUsed);
  // start enqueues everything up front, then closes
  const started = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new Uint8Array([1, 2]));
      controller.enqueue(new Uint8Array([3]));
      controller.close();
    },
  });
  console.log(Array.from(await new Response(started).bytes()).join(","));
  // an async pull, and a cancel when the reader stops early
  let n = 0;
  const endless = new ReadableStream<Uint8Array>({
    async pull(controller) {
      await Promise.resolve();
      controller.enqueue(new Uint8Array([n++]));
    },
    cancel() {
      console.log("cancelled after", n);
    },
  });
  const r2 = endless.getReader();
  console.log((await r2.read()).value?.[0], (await r2.read()).value?.[0]);
  await r2.cancel();
  // an error from the controller reaches the reader
  const bad = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.error(new Error("source failed"));
    },
  });
  try {
    await new Response(bad).text();
  } catch (e) {
    console.log("caught", (e as Error).message);
  }
}
main();

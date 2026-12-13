// Streaming the reply, cancelled halfway with AbortController: the pending read() ends with AbortError, and there is no more data afterward.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const controller = new AbortController();
  const res = await fetch(base + "/chat/completions?ms=20", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer test-key" },
    body: JSON.stringify({ model: "m", stream: true, messages: [{ role: "user", content: "要被打断的回答" }] }),
    signal: controller.signal,
  });
  console.log(res.status);
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let deltas = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        console.log("stream ended normally?");
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      let nl = buffer.indexOf("\n\n");
      while (nl >= 0) {
        const line = buffer.slice(0, nl);
        buffer = buffer.slice(nl + 2);
        if (line.startsWith("data: ") && line !== "data: [DONE]") {
          deltas++;
          if (deltas === 4) {
            console.log("aborting after", deltas);
            controller.abort();
          }
        }
        nl = buffer.indexOf("\n\n");
      }
    }
  } catch (e) {
    const err = e as Error;
    console.log("caught", err.name, err.message, e instanceof DOMException, controller.signal.aborted);
  }
  console.log("deltas", deltas);
  // Reading again after cancel: still the same error.
  try {
    await reader.read();
    console.log("read ok?");
  } catch (e) {
    console.log("again", (e as Error).name);
  }
  // Cancelling does not affect other requests.
  const r2 = await fetch(base + "/status/200?body=still-works");
  console.log(await r2.text());
}

main();

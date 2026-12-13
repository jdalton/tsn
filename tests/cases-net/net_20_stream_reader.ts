// Streaming the response body: the server sends a chunk every so often, processed as it arrives.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const res = await fetch(base + "/slow?n=5&ms=40");
  console.log(res.status, res.body !== null, res.bodyUsed);
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let chunks = 0;
  const lines: string[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks++;
    text += decoder.decode(value, { stream: true });
    // Splitting by lines: the last segment may not be fully received yet, so it is kept.
    let nl = text.indexOf("\n");
    while (nl >= 0) {
      lines.push(text.slice(0, nl));
      text = text.slice(nl + 1);
      nl = text.indexOf("\n");
    }
  }
  text += decoder.decode();
  console.log(lines.join(","), JSON.stringify(text));
  console.log("chunks >= 2:", chunks >= 2, "bodyUsed:", res.bodyUsed);
  // Reading again after finishing is still done.
  const again = await reader.read();
  console.log(again.done, again.value === undefined);
  reader.releaseLock();
  console.log(res.body!.locked);
}

main();

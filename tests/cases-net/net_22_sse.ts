// SSE (text/event-stream): split by lines as they arrive, accumulating into events.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Tick {
  i: number;
  text: string;
}

interface SseEvent {
  event: string;
  data: string;
}

async function* events(res: Response): AsyncGenerator<SseEvent> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let event = "message";
  let data: string[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl = buffer.indexOf("\n");
    while (nl >= 0) {
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 1);
      if (line === "") {
        if (data.length > 0) yield { event, data: data.join("\n") };
        event = "message";
        data = [];
      } else if (line.startsWith("event:")) {
        event = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        data.push(line.slice(5).trim());
      }
      nl = buffer.indexOf("\n");
    }
  }
}

async function main(): Promise<void> {
  const res = await fetch(base + "/sse?n=6&ms=15", { headers: { Accept: "text/event-stream" } });
  console.log(res.status, res.headers.get("content-type"), res.headers.get("cache-control"));
  let count = 0;
  let sum = 0;
  for await (const ev of events(res)) {
    if (ev.data === "[DONE]") {
      console.log("done marker, event =", ev.event);
      break;
    }
    const tick = JSON.parse(ev.data) as Tick;
    count++;
    sum += tick.i;
    console.log(ev.event, tick.i, tick.text);
  }
  console.log(count, sum);
}

main();

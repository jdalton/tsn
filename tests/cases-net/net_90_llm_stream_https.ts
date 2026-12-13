// End-to-end: like an LLM SDK, send one round of streaming requests to an HTTPS API (an Anthropic-style Messages API on a local test server).
// The options object stored in a variable first (RequestInit), request headers are { name: value }, and the timeout uses AbortSignal.timeout;
// The body is split into events by SSE (event: / data: pairs separated by blank lines) and yielded one by one with an async generator; on error, APIError is thrown in the API's error format.
const baseURL = "https://localhost:" + process.env.TSN_NET_HTTPS;

interface StreamEvent {
  type: string;
  index?: number;
  delta?: { type?: string; text?: string; stop_reason?: string | null };
  message?: { id: string; model: string; usage: { input_tokens: number; output_tokens: number } };
  usage?: { output_tokens: number };
}

interface ErrorBody {
  type: string;
  error: { type: string; message: string };
}

interface ServerSentEvent {
  event: string;
  data: string;
}

class APIError extends Error {
  status: number;
  kind: string;
  constructor(status: number, kind: string, message: string) {
    super(status + " " + kind + ": " + message);
    this.name = "APIError";
    this.status = status;
    this.kind = kind;
  }
}

// The lines of one event: event: name, data: content (there can be several data lines, joined by newlines).
function parseEvent(block: string): ServerSentEvent | null {
  let event = "message";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon < 0 ? line : line.slice(0, colon);
    let value = colon < 0 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "event") event = value;
    else if (field === "data") data.push(value);
  }
  if (data.length === 0) return null;
  return { event: event, data: data.join("\n") };
}

async function* sse(res: Response): AsyncGenerator<ServerSentEvent> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let cut = buffer.indexOf("\n\n");
    while (cut >= 0) {
      const ev = parseEvent(buffer.slice(0, cut));
      buffer = buffer.slice(cut + 2);
      if (ev !== null) yield ev;
      cut = buffer.indexOf("\n\n");
    }
  }
  buffer += decoder.decode();
  if (buffer.trim() !== "") {
    const ev = parseEvent(buffer);
    if (ev !== null) yield ev;
  }
}

class Client {
  apiKey: string;
  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async request(prompt: string, stream: boolean, signal: AbortSignal): Promise<Response> {
    const init: RequestInit = {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": this.apiKey, "anthropic-version": "2023-06-01", accept: stream ? "text/event-stream" : "application/json" },
      body: JSON.stringify({ model: "test-model", max_tokens: 64, stream: stream, messages: [{ role: "user", content: prompt }] }),
      signal: signal,
    };
    const res = await fetch(baseURL + "/v1/messages", init);
    if (!res.ok) {
      const err = (await res.json()) as ErrorBody;
      throw new APIError(res.status, err.error.type, err.error.message);
    }
    return res;
  }

  // One round of streaming conversation: onText is called for each piece of text received; returns the full text, the stop reason, and how many tokens were used.
  async stream(prompt: string, onText: (t: string) => void, signal?: AbortSignal): Promise<string> {
    const res = await this.request(prompt, true, signal ?? AbortSignal.timeout(10000));
    console.log("status", res.status, res.headers.get("content-type"), res.headers.get("request-id"));
    let text = "";
    let stop = "";
    let inTokens = 0;
    let outTokens = 0;
    const seen: string[] = [];
    for await (const ev of sse(res)) {
      if (seen.indexOf(ev.event) < 0) seen.push(ev.event);
      const data = JSON.parse(ev.data) as StreamEvent;
      if (data.type !== ev.event) throw new Error("事件名对不上：" + ev.event + " / " + data.type);
      if (data.type === "message_start" && data.message !== undefined) inTokens = data.message.usage.input_tokens;
      if (data.type === "content_block_delta" && data.delta !== undefined && data.delta.text !== undefined) {
        text += data.delta.text;
        onText(data.delta.text);
      }
      if (data.type === "message_delta") {
        if (data.delta !== undefined && data.delta.stop_reason !== undefined && data.delta.stop_reason !== null) stop = data.delta.stop_reason;
        if (data.usage !== undefined) outTokens = data.usage.output_tokens;
      }
    }
    console.log("events", seen.join(","));
    console.log("stop", stop, "tokens", inTokens, outTokens);
    return text;
  }
}

async function main(): Promise<void> {
  const client = new Client("test-key");
  const pieces: string[] = [];
  const text = await client.stream("你好，tsn", (t) => pieces.push(t));
  console.log(pieces.length, JSON.stringify(pieces.slice(0, 3)));
  console.log(text);

  // The non-streaming kind.
  const res = await client.request("一次给完", false, AbortSignal.timeout(10000));
  const whole = (await res.json()) as { content: { type: string; text: string }[]; stop_reason: string; usage: { input_tokens: number; output_tokens: number } };
  console.log(whole.content[0].text.length, whole.stop_reason, whole.usage.output_tokens);

  // Wrong key: throws in the API's error format.
  try {
    await new Client("wrong").stream("x", () => {});
  } catch (e) {
    console.log((e as Error).name, (e as Error).message, e instanceof APIError ? e.status : -1);
  }

  // Stop after receiving the third piece: after cancelling, the for await there throws signal.reason.
  const ctrl = new AbortController();
  let got = 0;
  try {
    await client.stream("中途取消", () => {
      got++;
      if (got === 3) ctrl.abort(new Error("用户按了 Esc"));
    }, ctrl.signal);
  } catch (e) {
    console.log("aborted after", got, (e as Error).message);
  }
}

main();

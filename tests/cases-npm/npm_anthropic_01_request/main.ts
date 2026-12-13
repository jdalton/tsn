// @anthropic-ai/sdk route ①: request building and response handling with a fake fetch (no network), the way pi's
// ai/src/api/anthropic-messages.ts uses the SDK: a subclass of the SDK client overriding a protected hook, the four client
// shapes pi builds (API key, OAuth/Copilot bearer token, header-owned auth, withOptions clone), `client.beta.messages.create(body, opts).asResponse()`
// with pi parsing the SSE body itself, and `APIError` from a non-2xx answer. Must print byte-for-byte what the real package prints
// under Node (expect.txt, see README.md).
import Anthropic, { type ClientOptions } from "@anthropic-ai/sdk";
import type { MessageCreateParamsStreaming } from "@anthropic-ai/sdk/resources/beta/messages/messages.js";

class PiAnthropic extends Anthropic {
  protected override _shouldResolveDefaultCredentials(): boolean {
    return false;
  }
}

type Captured = { url: string; method: string; headers: [string, string][]; body: string };
const captured: Captured[] = [];

const sseBody =
  'event: message_start\ndata: {"type":"message_start","message":{"id":"msg_1","type":"message","role":"assistant","model":"claude-x","content":[],"stop_reason":null,"usage":{"input_tokens":10,"output_tokens":1}}}\n\n' +
  'event: content_block_start\ndata: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}\n\n' +
  'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Hi"}}\n\n' +
  'event: message_stop\ndata: {"type":"message_stop"}\n\n';

let answerStatus = 200;

const fakeFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const headers: [string, string][] = [];
  const h = new Headers(init?.headers);
  const keys: string[] = [];
  for (const [k] of h.entries()) keys.push(k);
  keys.sort();
  for (const k of keys) {
    // these carry the Node version / platform of the machine that produced expect.txt
    if (k === "x-stainless-runtime-version" || k === "x-stainless-os" || k === "x-stainless-arch") continue;
    headers.push([k, h.get(k) ?? ""]);
  }
  captured.push({ url: String(input), method: init?.method ?? "GET", headers, body: String(init?.body ?? "") });
  if (answerStatus !== 200) {
    return new Response(
      '{"type":"error","error":{"type":"invalid_request_error","message":"thread: Extra inputs are not permitted","details":{"error_code":"thread_unsupported_request"}},"request_id":"req_9"}',
      { status: answerStatus, headers: { "content-type": "application/json", "request-id": "req_9" } },
    );
  }
  return new Response(sseBody, { status: 200, headers: { "content-type": "text/event-stream", "request-id": "req_1" } });
};

function dump(): void {
  for (const c of captured) console.log(JSON.stringify(c));
  captured.length = 0;
}

const body: MessageCreateParamsStreaming = {
  model: "claude-x",
  max_tokens: 64,
  stream: true,
  system: [{ type: "text", text: "be brief", cache_control: { type: "ephemeral" } }],
  messages: [
    { role: "user", content: [{ type: "text", text: "hi" }] },
    { role: "assistant", content: [{ type: "tool_use", id: "tu_1", name: "read", input: { path: "a.ts" } }] },
    { role: "user", content: [{ type: "tool_result", tool_use_id: "tu_1", content: "ok" }] },
  ],
  tools: [{ name: "read", description: "read a file", input_schema: { type: "object", properties: { path: { type: "string" } }, required: ["path"] } }],
  betas: ["fine-grained-tool-streaming-2025-05-14"],
  temperature: 0.5,
};

async function readEvents(response: Response): Promise<void> {
  const text = await response.text();
  for (const block of text.split("\n\n")) {
    if (!block) continue;
    const data = block.split("\n").find((l) => l.startsWith("data: "));
    const ev = JSON.parse(data!.slice(6)) as { type: string };
    console.log(" event", ev.type);
  }
}

async function send(label: string, client: Anthropic, opts: { signal?: AbortSignal; timeout?: number; maxRetries: number }): Promise<void> {
  console.log("==" + label);
  const response = await client.beta.messages.create(body, opts).asResponse();
  console.log(" status", response.status, response.headers.get("request-id"));
  await readEvents(response);
  dump();
}

async function main(): Promise<void> {
  const keyOptions: ClientOptions = {
    apiKey: "sk-ant-api-123",
    authToken: null,
    baseURL: "https://api.anthropic.com",
    dangerouslyAllowBrowser: true,
    fetch: fakeFetch,
    defaultHeaders: { accept: "application/json", "anthropic-dangerous-direct-browser-access": "true", "x-session-affinity": "s1" },
  };
  const keyClient = new PiAnthropic(keyOptions);
  await send("api key", keyClient, { maxRetries: 0 });
  await send("api key, timeout", keyClient, { timeout: 5000, maxRetries: 0 });

  const oauth = new PiAnthropic({
    apiKey: null,
    authToken: "sk-ant-oat-456",
    baseURL: "https://example.test/anthropic/",
    dangerouslyAllowBrowser: true,
    fetch: fakeFetch,
    defaultHeaders: { accept: "application/json", "user-agent": "claude-cli/2.1.0", "x-app": "cli" },
  });
  await send("oauth", oauth, { signal: new AbortController().signal, maxRetries: 0 });

  const headerOwned = new PiAnthropic({
    apiKey: null,
    authToken: null,
    baseURL: "https://proxy.test",
    dangerouslyAllowBrowser: true,
    fetch: fakeFetch,
    defaultHeaders: { authorization: "Bearer from-header", "x-api-key": "" },
  });
  await send("header-owned", headerOwned, { maxRetries: 0 });

  const cloned = keyClient.withOptions({ defaultHeaders: { "x-extra": "1" } });
  await send("withOptions", cloned, { maxRetries: 0 });

  answerStatus = 400;
  try {
    await keyClient.beta.messages.create(body, { maxRetries: 0 }).asResponse();
    console.log("no error?");
  } catch (error) {
    console.log("==error");
    console.log(" APIError", error instanceof Anthropic.APIError, error instanceof Anthropic.BadRequestError);
    if (error instanceof Anthropic.APIError) {
      console.log(" status", error.status, error.type, error.requestID);
      console.log(" message", error.message);
      const e = error.error as { error?: { details?: { error_code?: unknown } } } | undefined;
      console.log(" code", e?.error?.details?.error_code);
    }
  }
  dump();
}

main();

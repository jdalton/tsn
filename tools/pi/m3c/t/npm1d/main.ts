// openai route ①: chat completions streaming the way pi's packages/ai/src/api/openai-completions.ts uses the SDK
// against an OpenAI-compatible endpoint (deepseek): `new OpenAI({apiKey, baseURL, dangerouslyAllowBrowser, fetch, defaultHeaders})`,
// `client.chat.completions.create(params, {maxRetries: 0}).withResponse()`, then iterating the SDK's own Stream (SSE decoding).
// A fake fetch answers with a recorded server-sent-event stream (no network). The compiled program must print byte-for-byte the
// same as `node --experimental-strip-types main.ts` running the real package (expect.txt, see README.md).
import OpenAI from "openai";
import type { ChatCompletionChunk, ChatCompletionCreateParamsStreaming } from "openai/resources/chat/completions.js";

type Captured = { url: string; method: string; headers: [string, string][]; body: string };
const captured: Captured[] = [];

// Machine-specific headers the SDK sends (Node version, OS, architecture) are left out of the output.
const skipHeaders = ["x-stainless-runtime-version", "x-stainless-os", "x-stainless-arch"];

// A deepseek-reasoner style stream: reasoning_content deltas, content deltas, a tool call split over two chunks,
// a finish chunk, a usage-only chunk, then [DONE]. Lines end with \n\n as deepseek sends them; one event is split
// across two network chunks and one keep-alive comment is included, to exercise the SDK's SSE decoder.
const events: string[] = [
  '{"id":"cmpl-1","object":"chat.completion.chunk","created":1733400000,"model":"deepseek-reasoner","system_fingerprint":"fp_1","choices":[{"index":0,"delta":{"role":"assistant","content":null,"reasoning_content":"Let me"},"logprobs":null,"finish_reason":null}]}',
  '{"id":"cmpl-1","object":"chat.completion.chunk","created":1733400000,"model":"deepseek-reasoner","system_fingerprint":"fp_1","choices":[{"index":0,"delta":{"content":null,"reasoning_content":" think."},"logprobs":null,"finish_reason":null}]}',
  '{"id":"cmpl-1","object":"chat.completion.chunk","created":1733400000,"model":"deepseek-reasoner","system_fingerprint":"fp_1","choices":[{"index":0,"delta":{"content":"Hello, "},"logprobs":null,"finish_reason":null}]}',
  '{"id":"cmpl-1","object":"chat.completion.chunk","created":1733400000,"model":"deepseek-reasoner","system_fingerprint":"fp_1","choices":[{"index":0,"delta":{"content":"world 你好!"},"logprobs":null,"finish_reason":null}]}',
  '{"id":"cmpl-1","object":"chat.completion.chunk","created":1733400000,"model":"deepseek-reasoner","system_fingerprint":"fp_1","choices":[{"index":0,"delta":{"tool_calls":[{"index":0,"id":"call_0","type":"function","function":{"name":"read","arguments":"{\\"path\\":"}}]},"logprobs":null,"finish_reason":null}]}',
  '{"id":"cmpl-1","object":"chat.completion.chunk","created":1733400000,"model":"deepseek-reasoner","system_fingerprint":"fp_1","choices":[{"index":0,"delta":{"tool_calls":[{"index":0,"function":{"arguments":"\\"a.ts\\"}"}}]},"logprobs":null,"finish_reason":null}]}',
  '{"id":"cmpl-1","object":"chat.completion.chunk","created":1733400000,"model":"deepseek-reasoner","system_fingerprint":"fp_1","choices":[{"index":0,"delta":{"content":""},"logprobs":null,"finish_reason":"tool_calls"}]}',
  '{"id":"cmpl-1","object":"chat.completion.chunk","created":1733400000,"model":"deepseek-reasoner","system_fingerprint":"fp_1","choices":[],"usage":{"prompt_tokens":20,"completion_tokens":12,"total_tokens":32,"prompt_tokens_details":{"cached_tokens":8},"completion_tokens_details":{"reasoning_tokens":4},"prompt_cache_hit_tokens":8,"prompt_cache_miss_tokens":12}}',
];
let sse = ": keep-alive\n\n";
for (const e of events) sse += "data: " + e + "\n\n";
sse += "data: [DONE]\n\n";

function bodyStream(text: string): ReadableStream<Uint8Array> {
  const bytes = new TextEncoder().encode(text);
  // Split in three network chunks, the first cut inside an event and inside a multi-byte character.
  const cut1 = text.indexOf("Hello") + 3;
  const cut2 = new TextEncoder().encode(text.slice(0, text.indexOf("你"))).length + 1;
  const parts = [bytes.slice(0, cut1), bytes.slice(cut1, cut2), bytes.slice(cut2)];
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < parts.length) controller.enqueue(parts[i++]);
      else controller.close();
    },
  });
}

let mode = "ok";
const fakeFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  console.log("fakeFetch", String(input));
  const headers: [string, string][] = [];
  const h = new Headers(init?.headers);
  const keys: string[] = [];
  for (const [k] of h.entries()) {
    if (!skipHeaders.includes(k)) keys.push(k);
  }
  keys.sort();
  for (const k of keys) headers.push([k, h.get(k) ?? ""]);
  captured.push({ url: String(input), method: init?.method ?? "GET", headers, body: String(init?.body ?? "") });
  if (mode === "error") {
    return new Response('{"error":{"message":"Model Not Exist","type":"invalid_request_error","param":null,"code":"invalid_request_error"}}', {
      status: 400,
      statusText: "Bad Request",
      headers: { "content-type": "application/json", "x-request-id": "req-err-1" },
    });
  }
  return new Response(bodyStream(sse), {
    status: 200,
    statusText: "OK",
    headers: { "content-type": "text/event-stream; charset=utf-8", "x-request-id": "req-1" },
  });
};

function printCaptured(): void {
  for (const c of captured) {
    console.log(c.method, c.url);
    for (const [k, v] of c.headers) console.log("  " + k + ": " + v);
    console.log("  body " + c.body);
  }
  captured.length = 0;
}

function printChunk(chunk: ChatCompletionChunk): void {
  // the fields pi's openai-completions.ts reads
  const choice = chunk.choices[0];
  console.log("chunk", chunk.id, chunk.model, chunk.choices.length, choice?.finish_reason ?? "-");
  if (choice) {
    const delta = choice.delta as ChatCompletionChunk.Choice.Delta & { reasoning_content?: string | null };
    if (delta.content !== undefined) console.log("  content", JSON.stringify(delta.content));
    if (delta.reasoning_content !== undefined) console.log("  reasoning_content", JSON.stringify(delta.reasoning_content));
    if (delta.tool_calls) {
      for (const tc of delta.tool_calls) {
        console.log("  tool_call", tc.index, tc.id ?? "-", tc.type ?? "-", tc.function?.name ?? "-", JSON.stringify(tc.function?.arguments));
      }
    }
  }
  if (chunk.usage) {
    const u = chunk.usage as typeof chunk.usage & { prompt_cache_hit_tokens?: number };
    console.log("  usage", u.prompt_tokens, u.completion_tokens, u.total_tokens,
      u.prompt_tokens_details?.cached_tokens, u.completion_tokens_details?.reasoning_tokens, u.prompt_cache_hit_tokens);
  }
}

async function main(): Promise<void> {
  const client = new OpenAI({
    apiKey: "sk-test-123",
    baseURL: "https://api.deepseek.com",
    dangerouslyAllowBrowser: true,
    fetch: fakeFetch,
    defaultHeaders: { "x-client-request-id": "session-1", "User-Agent": "pi-test/1.0" },
  });
  const params: ChatCompletionCreateParamsStreaming = {
    model: "deepseek-reasoner",
    messages: [
      { role: "system", content: "You are terse." },
      { role: "user", content: "Say hello." },
    ],
    stream: true,
    stream_options: { include_usage: true },
    max_completion_tokens: 256,
  };
  console.log("==stream");
  const pr = client.chat.completions.create(params, { maxRetries: 0 }).withResponse();
  pr.catch((e: any) => {
    console.log("ERR", String(e));
    let c: any = e.cause;
    for (let i = 0; i < 4 && c; i++) {
      console.log("cause", String(c));
      c = c.cause;
    }
  });
  const { data: stream, response } = await pr;
  printCaptured();
  console.log("status", response.status, response.headers.get("content-type"), response.headers.get("x-request-id"));
  let n = 0;
  for await (const chunk of stream) {
    printChunk(chunk);
    n++;
  }
  console.log("chunks", n);

  console.log("==error");
  mode = "error";
  try {
    await client.chat.completions.create({ ...params, model: "nope" }, { maxRetries: 0 }).withResponse();
    console.log("no error");
  } catch (e) {
    printCaptured();
    if (e instanceof OpenAI.APIError) {
      console.log("APIError", e.status, e.name, e instanceof OpenAI.BadRequestError, e.requestID, e.type, e.code);
      console.log("  message", e.message);
    } else {
      console.log("other error", String(e));
    }
  }
}

main();

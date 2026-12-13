// @google/genai route ①: request building with a fake fetch (no network).
// The compiled program must print byte-for-byte the same as `node --experimental-strip-types main.ts`
// running the real package (the Node entry dist/node/index.mjs; expect.txt, see README.md). The fake fetch answers
// with a server-sent-event stream, so both request building and response parsing (the SDK's converters, which read
// and write the data by path) are exercised, and the chunks are read the way pi's google provider reads them.
import {GoogleGenAI, type GenerateContentParameters} from "@google/genai";

type Captured = {
  url: string;
  method: string;
  headers: [string, string][];
  body: string;
};

const captured: Captured[] = [];

// Two SSE events as Gemini sends them: a thinking part with a signature, then text + a function call with usage metadata.
// Keys the SDK's types do not all declare (safetyRatings, modelVersion, extra fields) are kept by the SDK as-is.
const chunk1 = '{"candidates":[{"content":{"parts":[{"text":"Let me think","thought":true,"thoughtSignature":"c2ln"}],"role":"model"},"index":0}],"usageMetadata":{"promptTokenCount":12,"totalTokenCount":12},"modelVersion":"gemini-3.0-flash","responseId":"resp-1"}';
const chunk2 = '{"candidates":[{"content":{"parts":[{"text":"Hello"},{"functionCall":{"id":"call-1","name":"read","args":{"path":"a.ts","limit":2}}}],"role":"model"},"finishReason":"STOP","index":0,"safetyRatings":[]}],"usageMetadata":{"promptTokenCount":12,"candidatesTokenCount":7,"thoughtsTokenCount":3,"cachedContentTokenCount":4,"totalTokenCount":22},"modelVersion":"gemini-3.0-flash","responseId":"resp-1"}';
const sseBody = "data: " + chunk1 + "\r\n\r\ndata: " + chunk2 + "\r\n\r\n";

const fakeFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const headers: [string, string][] = [];
  if (init?.headers) {
    const h = init.headers as Headers;
    const keys: string[] = [];
    for (const [k] of h.entries()) {
      keys.push(k);
    }
    keys.sort();
    for (const k of keys) {
      headers.push([k, h.get(k) ?? ""]);
    }
  }
  captured.push({
    url: String(input),
    method: init?.method ?? "GET",
    headers,
    body: String(init?.body ?? ""),
  });
  return new Response(sseBody, {
    status: 200,
    statusText: "OK",
    headers: {"content-type": "text/event-stream"},
  });
};

async function run(
  label: string,
  ai: GoogleGenAI,
  params: GenerateContentParameters,
): Promise<void> {
  console.log("==" + label);
  const stream = await ai.models.generateContentStream(params);
  for await (const chunk of stream) {
    // the fields pi's google-generative-ai.ts reads
    console.log("chunk", chunk.responseId, chunk.promptFeedback?.blockReason);
    const candidate = chunk.candidates?.[0];
    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.text !== undefined) console.log(" text", JSON.stringify(part.text), part.thought === true, part.thoughtSignature);
        if (part.functionCall) {
          console.log(" call", part.functionCall.id, part.functionCall.name, JSON.stringify((part.functionCall.args as Record<string, any>) ?? {}));
        }
      }
    }
    if (candidate?.finishReason) console.log(" finish", candidate.finishReason);
    if (chunk.usageMetadata) {
      const u = chunk.usageMetadata;
      console.log(" usage", (u.promptTokenCount || 0) - (u.cachedContentTokenCount || 0), (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0), u.cachedContentTokenCount || 0, u.totalTokenCount || 0);
    }
  }
  for (const c of captured) {
    console.log(JSON.stringify(c));
  }
  captured.length = 0;
}

async function main(): Promise<void> {
  const gemini = new GoogleGenAI({
    apiKey: "gemini-key-123",
    httpOptions: {fetch: fakeFetch},
  });
  await run("gemini", gemini, {
    model: "gemini-3.0-flash",
    contents: [{role: "user", parts: [{text: "hi"}]}],
    config: {automaticContinuation: false, temperature: 0.5, maxOutputTokens: 32},
  });

  const vertex = new GoogleGenAI({
    vertexai: true,
    apiKey: "vertex-key-456",
    apiVersion: "v1",
    httpOptions: {fetch: fakeFetch},
  });
  await run("vertex", vertex, {
    model: "gemini-3.0-flash",
    contents: "hi",
    config: {automaticContinuation: false},
  });
}

main();

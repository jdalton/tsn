// An OpenAI-like API, non-streaming: POST a piece of JSON with Authorization and get a JSON back.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Message {
  role: string;
  content: string;
}

interface ChatRequest {
  model: string;
  messages: Message[];
  stream: boolean;
}

interface ChatResponse {
  id: string;
  object: string;
  model: string;
  choices: { index: number; message: Message; finish_reason: string }[];
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}

interface ApiError {
  error: { message: string; type?: string };
}

async function chat(apiKey: string, prompt: string): Promise<string> {
  const body: ChatRequest = { model: "test-model", messages: [{ role: "system", content: "你是一个测试" }, { role: "user", content: prompt }], stream: false };
  const res = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = (await res.json()) as ApiError;
    throw new Error("API " + res.status + " " + res.statusText + ": " + err.error.message);
  }
  const data = (await res.json()) as ChatResponse;
  console.log(data.id, data.object, data.model, data.choices.length, data.choices[0].finish_reason, data.usage.total_tokens);
  return data.choices[0].message.content;
}

async function main(): Promise<void> {
  console.log(await chat("test-key", "你好，世界"));
  try {
    await chat("wrong-key", "hi");
  } catch (e) {
    console.log((e as Error).message);
  }
  // Wrong method.
  const res = await fetch(base + "/chat/completions");
  console.log(res.status, res.statusText, ((await res.json()) as ApiError).error.message);
}

main();

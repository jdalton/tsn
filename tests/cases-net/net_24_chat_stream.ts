// An OpenAI-like API, streaming: POST JSON with Authorization, receive the reply chunk by chunk over SSE, splitting by lines as it arrives.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Delta {
  role?: string;
  content?: string;
}

interface Chunk {
  id: string;
  object: string;
  model: string;
  choices: { index: number; delta: Delta; finish_reason: string | null }[];
}

async function streamChat(prompt: string, onDelta: (text: string) => void): Promise<string> {
  const res = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer test-key", Accept: "text/event-stream" },
    body: JSON.stringify({ model: "test-model", stream: true, messages: [{ role: "user", content: prompt }] }),
  });
  if (!res.ok || res.body === null) throw new Error("请求失败 " + res.status);
  console.log(res.status, res.headers.get("content-type"));
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finish = "";
  let sawDone = false;
  while (!sawDone) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6);
      if (data === "[DONE]") {
        sawDone = true;
        break;
      }
      const chunk = JSON.parse(data) as Chunk;
      const choice = chunk.choices[0];
      if (choice.delta.content !== undefined && choice.delta.content !== "") onDelta(choice.delta.content);
      if (choice.finish_reason !== null) finish = choice.finish_reason;
    }
  }
  return finish;
}

async function main(): Promise<void> {
  const pieces: string[] = [];
  const finish = await streamChat("流式测试", (t) => pieces.push(t));
  console.log(pieces.length, finish);
  console.log(pieces.join(""));
  console.log(pieces.slice(0, 3).join("|"));
}

main();

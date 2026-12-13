// Several rounds of conversation like a coding assistant: each round sends the history, streams the reply, and appends it to the history when done.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

interface Chunk {
  choices: { delta: { role?: string; content?: string }; finish_reason: string | null }[];
}

class ChatClient {
  private history: Message[] = [];
  private readonly url: string;
  private readonly apiKey: string;
  turns = 0;

  constructor(baseUrl: string, apiKey: string, system: string) {
    this.url = baseUrl + "/chat/completions?ms=2";
    this.apiKey = apiKey;
    this.history.push({ role: "system", content: system });
  }

  async send(text: string, onToken: (t: string) => void): Promise<string> {
    this.history.push({ role: "user", content: text });
    const res = await fetch(this.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + this.apiKey },
      body: JSON.stringify({ model: "test-model", stream: true, messages: this.history }),
    });
    if (!res.ok) {
      const detail = await res.text();
      this.history.pop();
      throw new Error("HTTP " + res.status + ": " + detail);
    }
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let pending = "";
    let answer = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split("\n");
      pending = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data: ") || line === "data: [DONE]") continue;
        const chunk = JSON.parse(line.slice(6)) as Chunk;
        const piece = chunk.choices[0].delta.content;
        if (piece !== undefined && piece.length > 0) {
          answer += piece;
          onToken(piece);
        }
      }
    }
    this.history.push({ role: "assistant", content: answer });
    this.turns++;
    return answer;
  }

  size(): number {
    return this.history.length;
  }
}

async function main(): Promise<void> {
  const client = new ChatClient(base, "test-key", "你是测试用的助手");
  let tokens = 0;
  const a1 = await client.send("第一个问题", () => tokens++);
  console.log(a1);
  const a2 = await client.send("第二个问题", () => tokens++);
  console.log(a2);
  console.log(client.turns, client.size(), tokens);

  const bad = new ChatClient(base, "wrong", "x");
  try {
    await bad.send("hi", () => {});
  } catch (e) {
    console.log((e as Error).message, bad.size());
  }
}

main();

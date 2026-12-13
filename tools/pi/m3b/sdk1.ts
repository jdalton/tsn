import OpenAI from "openai";
async function main(): Promise<void> {
  const client = new OpenAI({ apiKey: "fake-key", baseURL: "http://127.0.0.1:18432/v1" });
  console.log("client");
  const stream = await client.chat.completions.create({
    model: "fake-1",
    messages: [{ role: "user", content: "hi" }],
    stream: true,
    stream_options: { include_usage: true },
  });
  console.log("stream");
  for await (const chunk of stream) {
    console.log(JSON.stringify(chunk.choices[0]?.delta ?? null), chunk.usage ? chunk.usage.total_tokens : "-");
  }
  console.log("done");
}
main().catch((e) => { console.log("error", String(e)); process.exitCode = 1; });

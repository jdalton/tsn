// pi's JSON path in miniature (docs/REPORT-dynrep.md): an OpenAI-style streamed chat completion as SSE lines, each `data:` payload
// JSON.parse'd to `any` and read field by field (choices[0].delta.content / tool_calls / usage), then the request body of the next
// turn (the whole message history) JSON.stringify'd, as pi-ai's openai-completions provider does per turn.
const words = ["Hello", " world", ",", " this", " is", " a", " streamed", " answer", " with", " some", " ünïcödé", " text", "."];
function chunkLine(i: number, turn: number): string {
  if (i % 50 === 49) return "data: " + JSON.stringify({ id: "chatcmpl-" + turn, object: "chat.completion.chunk", created: 1700000000 + turn, model: "gpt-x",
    choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: "call_" + i, type: "function", function: { name: "read", arguments: "{\"path\":\"src/f" + i + ".ts\"}" } }] }, finish_reason: null }] });
  return "data: " + JSON.stringify({ id: "chatcmpl-" + turn, object: "chat.completion.chunk", created: 1700000000 + turn, model: "gpt-x",
    choices: [{ index: 0, delta: { content: words[i % words.length] }, logprobs: null, finish_reason: null }] });
}
const turns = 200, perTurn = 400;
const history: any[] = [{ role: "system", content: "You are a helpful assistant." }];
let chars = 0, calls = 0, bodyLen = 0;
for (let t = 0; t < turns; t++) {
  const lines: string[] = [];
  for (let i = 0; i < perTurn; i++) lines.push(chunkLine(i, t));
  lines.push("data: " + JSON.stringify({ id: "chatcmpl-" + t, choices: [], usage: { prompt_tokens: 100 + t, completion_tokens: perTurn, total_tokens: 100 + t + perTurn } }));
  lines.push("data: [DONE]");
  let text = ""; const toolCalls: any[] = []; let usage: any = null;
  for (const line of lines) {
    if (!line.startsWith("data: ")) continue;
    const payload = line.slice(6);
    if (payload === "[DONE]") break;
    const chunk: any = JSON.parse(payload);
    if (chunk.usage) usage = chunk.usage;
    const choice = chunk.choices[0];
    if (!choice) continue;
    const delta = choice.delta;
    if (delta.content) text += delta.content;
    if (delta.tool_calls) for (const tc of delta.tool_calls) { toolCalls.push({ id: tc.id, name: tc.function.name, args: JSON.parse(tc.function.arguments) }); calls++; }
  }
  chars += text.length;
  history.push({ role: "user", content: "turn " + t });
  history.push({ role: "assistant", content: text, tool_calls: toolCalls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.args) } })) });
  if (history.length > 40) history.splice(1, 2);
  const body = JSON.stringify({ model: "gpt-x", stream: true, messages: history, usage: usage });
  bodyLen += body.length;
}
console.log(chars, calls, bodyLen);

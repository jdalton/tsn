// Objects of a union group (Message = UserMessage | AssistantMessage | ToolResultMessage, like pi's types.ts) built incrementally:
// a literal with the required fields, then optional fields assigned in an order that depends on the path taken; then enumerated
// (a spread copy as in pi's transform-messages.ts, and JSON.stringify). Node lists keys in insertion order.
interface TextContent { type: "text"; text: string; textSignature?: string }
interface ToolCall { type: "toolCall"; id: string; name: string; arguments: Record<string, unknown> }
interface Usage { input: number; output: number; totalTokens: number }
interface UserMessage { role: "user"; content: string; timestamp: number }
interface AssistantMessage {
  role: "assistant";
  content: (TextContent | ToolCall)[];
  model: string;
  responseId?: string;
  usage: Usage;
  stopReason: "stop" | "toolUse" | "error" | "pending";
  errorMessage?: string;
  rawStopReason?: string;
  timestamp: number;
  durationMs?: number;
}
interface ToolResultMessage { role: "toolResult"; toolCallId: string; content: TextContent[]; isError: boolean; timestamp: number }
type Message = UserMessage | AssistantMessage | ToolResultMessage;

function run(chunks: string[], fail: boolean): AssistantMessage {
  const output: AssistantMessage = { role: "assistant", content: [], model: "m1", usage: { input: 0, output: 0, totalTokens: 0 }, stopReason: "pending", timestamp: 7 };
  for (const c of chunks) {
    output.responseId ||= "resp_" + c.length;
    if (c.startsWith("tool:")) output.content.push({ type: "toolCall", id: "t" + output.content.length, name: c.slice(5), arguments: { n: c.length } });
    else {
      const last = output.content[output.content.length - 1];
      if (last && last.type === "text") last.text += c;
      else output.content.push({ type: "text", text: c });
    }
  }
  if (fail) {
    output.stopReason = "error";
    output.errorMessage = "boom";
  } else {
    output.rawStopReason = chunks.length > 2 ? "tool_calls" : "stop";
    output.stopReason = chunks.some((c) => c.startsWith("tool:")) ? "toolUse" : "stop";
  }
  output.durationMs = 3;
  return output;
}

function transform(messages: Message[]): Message[] {
  return messages.map((m) => {
    if (m.role !== "assistant") return m;
    const content = m.content.filter((b) => b.type !== "text" || b.text.length > 0);
    return { ...m, content };
  });
}

const msgs: Message[] = [
  { role: "user", content: "hi", timestamp: 1 },
  run(["Hel", "lo", "tool:get"], false),
  { role: "toolResult", toolCallId: "t1", content: [{ type: "text", text: "ok" }], isError: false, timestamp: 2 },
  run([], true),
  run(["x"], false),
];
for (const m of transform(msgs)) console.log(JSON.stringify(m));
console.log(Object.keys(msgs[3]).join(","));

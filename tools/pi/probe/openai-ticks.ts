// Microtask positions of the openai SDK's stream steps against tools/pi/fake-llm.mjs (tools/pi/probe.sh): which tick each
// body read resolves at, and each chunk the SDK yields, counted from the response; compared between Node and tsn.
import OpenAI from "openai";
import "node:util"; // the SDK asks for it with process.getBuiltinModule

let tick = 0;
let running = false;
// (capped: a microtask that requeues itself forever would starve timers and I/O)
function counter() {
  if (!running || tick >= 500) return;
  tick++;
  queueMicrotask(counter);
}
const out: string[] = [];
const log = (s: string) => out.push(`${s}@${tick}`);
const R = ReadableStreamDefaultReader.prototype as unknown as { read: () => Promise<ReadableStreamReadResult<Uint8Array>> };
const origRead = R.read;
R.read = function (this: unknown) {
  log("read");
  const p = origRead.call(this);
  p.then((x) => log(x.done ? "got-done" : `got${x.value.length}`));
  return p;
};
const client = new OpenAI({ baseURL: `http://127.0.0.1:${process.argv[2]}/v1`, apiKey: "k", maxRetries: 0 });
async function main() {
const { data: stream } = await client.chat.completions.create({ model: "fake-1", messages: [{ role: "user", content: "hi" }], stream: true }).withResponse();
running = true;
queueMicrotask(counter);
log("resp");
for await (const chunk of stream) {
  const d = chunk.choices[0]?.delta;
  log(`chunk:${d?.tool_calls ? "tool" : d?.content ? "text" : "other"}`);
}
log("end");
running = false;
console.log(out.join("\n"));
}
await main();

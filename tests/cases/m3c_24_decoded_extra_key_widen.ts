// A struct decoded from JSON whose text has a key its type does not name, then viewed through a wider type
// (pi's openai-completions.ts: `choice.delta as Delta & { reasoning_content?: string | null }`): the key is there, as in Node.
type Delta = { content?: string | null; role?: string };
type Chunk = { id: string; choices: { delta: Delta }[] };
const raw = '{"id":"a","choices":[{"delta":{"content":null,"reasoning_content":"think"}},{"delta":{"content":"x"}}]}';
function parse(s: string): Chunk {
  return JSON.parse(s);
}
const c = parse(raw);
for (const ch of c.choices) {
  const d = ch.delta as Delta & { reasoning_content?: string | null };
  console.log(d.content, d.reasoning_content);
  if (d.reasoning_content !== undefined) console.log("has", JSON.stringify(d.reasoning_content));
}
const lit: Delta = { content: "y" };
const w = lit as Delta & { reasoning_content?: string | null };
console.log(w.content, w.reasoning_content);

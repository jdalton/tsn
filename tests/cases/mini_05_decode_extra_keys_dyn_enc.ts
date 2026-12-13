// The program has a place that outputs a dynamic value as JSON (object[]), while also reading the result of JSON.parse as a type with nested objects:
// The decoded object is never placed into a dynamic value and so is never output as-is; therefore the extra keys in the response (real APIs always have them) should not stop the program.
// Previously: the "get field by name" function in the nested object's shape table placed fields into a dynamic value, which was treated as "having been placed into a dynamic value", so decoding checked keys by the strict rule
interface Chunk {
  choices: { index: number; delta: { content?: string | null }; finish_reason: string | null }[];
  usage?: { prompt_tokens: number; completion_tokens: number } | null;
}
interface ErrBody {
  error?: { message?: string };
}

function tools(names: string[]): object[] {
  return names.map((n) => ({ type: "function", name: n }));
}

const req = JSON.stringify({ model: "m", tools: tools(["a", "b"]) });
console.log(req);

const raw = '{"id":"x","object":"chunk","choices":[{"index":0,"delta":{"role":"assistant","content":"hi"},"logprobs":null,"finish_reason":null}],"usage":{"prompt_tokens":3,"completion_tokens":4,"total_tokens":7}}';
const c = JSON.parse(raw) as Chunk;
console.log(c.choices[0].delta.content, c.choices[0].finish_reason, c.usage?.prompt_tokens, c.usage?.completion_tokens);

const e = JSON.parse('{"error":{"message":"boom","type":"server_error","code":null}}') as ErrBody;
console.log(e.error?.message);
// (if the decoded object had been placed into a dynamic value, it could be output as-is: that still checks keys by the strict rule, see json.rs)

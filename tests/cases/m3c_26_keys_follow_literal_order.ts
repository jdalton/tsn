// An object literal written out of declaration order, handed on as unknown and stringified with a replacer function (openai's
// FallbackEncoder with a body observer) or enumerated: keys come in the literal's order, as with plain JSON.stringify.
interface Base { messages: string[]; model: string; max_tokens?: number | null; stream?: boolean | null; temperature?: number | null }
interface Streaming extends Base { stream: true }
interface NonStreaming extends Base { stream?: false | null }
type Params = Streaming | NonStreaming;
function enc(body: unknown, withReplacer: boolean): string {
  if (!withReplacer) return JSON.stringify(body);
  return JSON.stringify(body, function (this: object, key: string, value: unknown): unknown {
    return typeof value === "number" ? value + 1 : value;
  });
}
function send(p: Params): void {
  console.log(enc(p, false));
  console.log(enc(p, true));
  console.log(Object.keys(p as object).join(","));
}
const a: Streaming = { model: "m", messages: ["hi"], stream: true, max_tokens: 5 };
const b: NonStreaming = { messages: ["x"], temperature: 1, model: "n" };
send(a);
send(b);
send({ stream: true, model: "z", messages: [] });
type Point = { x: number; y: number; label?: string };
const p1: Point = { y: 2, x: 1 };
const p2: Point = { label: "l", x: 3, y: 4 };
for (const p of [p1, p2]) {
  const u: unknown = p;
  console.log(JSON.stringify(u), JSON.stringify(u, (k, v) => v), Object.keys(u as object).join(","));
}

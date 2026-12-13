// pi's transcript helpers (utils/transcript.ts) read any message list through `readonly { role: string }[]`; pi's Message union became
// dynamic-shaped (its AssistantMessage is built incrementally and enumerated, see codegen/grporder.rs), so a Message[] is an array of
// dynamic values that cannot be copied into an array of `{ role }` structs (the array is shared). tsn used to stop at runtime with
// "还不支持：从动态值的数组表示转成对象的数组表示"; now the `{ role: string }` type is dynamic-shaped too.
interface Sys { role: "system"; content: string; timestamp: number }
interface User { role: "user"; content: string; timestamp: number }
interface Asst { role: "assistant"; content: string[]; model: string; responseId?: string; errorMessage?: string; timestamp: number }
type Message = Sys | User | Asst;
declare const brand: unique symbol;
type Ctx = { messages: Message[]; readonly [brand]: true };

function head(ms: readonly { role: string }[]): Sys | undefined {
  const f = ms[0];
  return f && f.role === "system" ? (f as Sys) : undefined;
}
function collapse(c: Ctx): Ctx {
  const h = head(c.messages);
  const messages = c.messages.filter((m) => m.role !== "system");
  return { messages: h ? [h, ...messages] : messages } as Ctx;
}
function build(id: string | undefined, fail: boolean): Asst {
  const out: Asst = { role: "assistant", content: [], model: "m", timestamp: 2 };
  if (fail) out.errorMessage = "boom";
  out.responseId ||= id;
  return out;
}
const c = { messages: [{ role: "system", content: "s", timestamp: 0 }, { role: "user", content: "u", timestamp: 1 }, build("r1", true), build(undefined, false)] } as Ctx;
const r = collapse(c);
for (const m of r.messages) console.log(JSON.stringify(m));
console.log(JSON.stringify({ ...r.messages[2] }));

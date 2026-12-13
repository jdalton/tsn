interface Base { id: string; name: string }
interface Chat extends Base { api: "chat"; ctx: number }
interface Img extends Base { api: "img"; sizes: string[] }
type Any = Chat | Img;
const CHAT: Record<string, Chat & { provider: "x" }> = {
  a: { id: "a", name: "A", api: "chat", ctx: 1, provider: "x" },
  b: { id: "b", name: "B", api: "chat", ctx: 2, provider: "x" },
};
const IMGS: Record<string, Img & { provider: "x" }> = {
  i: { id: "i", name: "I", api: "img", sizes: ["s"], provider: "x" },
};
function make(o: { models: readonly Any[] }): readonly Any[] { return o.models; }
const ms = make({ models: [...Object.values(CHAT), ...Object.values(IMGS)] });
for (const m of ms) console.log(m.id, m.name, m.api, m.api === "chat" ? m.ctx : m.sizes.join(","));
console.log(ms.length, ms[0] === CHAT.a, ms[2] === IMGS.i);

// A union-group variant copied by `{ ...src, k: v }` (openai's `{ ...params, model: "nope" }`): the copy's keys come in src's own order,
// also when src's literal was not written in declaration order; k keeps its place.
type Model = "gpt-a" | "gpt-b";
interface Base { messages: string[]; model: (string & {}) | Model; max?: number; stream?: boolean | null }
interface Streaming extends Base { stream: true }
interface NonStreaming extends Base { stream?: false | null }
type Params = Streaming | NonStreaming;
function send(body: Params): void {
  console.log(JSON.stringify(body));
}
function sendS(body: Streaming): Streaming {
  send(body);
  return body;
}
const params: Streaming = { model: "m1", messages: ["a"], stream: true, max: 5 };
sendS(params);
const c = sendS({ ...params, model: "nope" });
console.log(c === params, params.model);
const inOrder: Streaming = { messages: ["x"], model: "gpt-a", stream: true };
sendS({ ...inOrder, model: "gpt-b" });
const ns: NonStreaming = { model: "m2", messages: ["b"] };
send(ns);

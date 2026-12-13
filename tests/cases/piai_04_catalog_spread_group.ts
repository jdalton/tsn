// A model catalog decoded from JSON whose key order is not the declaration order (pi's providers/data/*.json: "reasoning" comes before
// "input", "type" last), copied with an override straight into a parameter typed with one member of a union of model kinds (pi's tests
// and callers: `stream({ ...model, baseUrl }, context, options)`). The union group cannot record the source's key order, so tsn used
// to stop when decoding the catalog; now the model types are dynamic-shaped (insertion-ordered) and the copy keeps the JSON order.
interface Cost { input: number; output: number }
interface BaseModel<TApi extends string> { api: TApi; id: string; name: string; baseUrl: string; input: string[]; cost: Cost; headers?: Record<string, string> }
interface ChatModel<TApi extends string> extends BaseModel<TApi> { type?: "chat"; reasoning: boolean; contextWindow: number; maxTokens: number }
interface ImageModel extends BaseModel<string> { type: "image"; output: string[] }
type Api = "m-chat" | "o-chat";
type AnyModel = ChatModel<Api> | ImageModel;

const text = '{"a":{"id":"a","name":"A","api":"m-chat","baseUrl":"https://x","reasoning":false,"input":["text"],"cost":{"input":0.3,"output":0.9},"contextWindow":1000,"maxTokens":10,"type":"chat"},' +
  '"b":{"id":"b","name":"B","api":"img","baseUrl":"https://y","input":["text"],"cost":{"input":1,"output":2},"type":"image","output":["image"]}}';
// pi: ChatModelCatalog<typeof values, "mistral"> maps each key to `Model<…> & { id: …; provider: … }`
const catalog = JSON.parse(text) as { a: ChatModel<"m-chat"> & { id: "a" } };
const images = JSON.parse(text) as Record<string, ImageModel>;

function run(model: ChatModel<"m-chat">): void {
  console.log(model.id, model.baseUrl, model.reasoning, model.contextWindow, model.maxTokens, model.cost.input, model.input.join("+"));
}
const m = catalog.a;
run({ ...m, baseUrl: "http://127.0.0.1:3" });
const all: (ChatModel<"m-chat"> | ImageModel)[] = [{ ...m, baseUrl: "http://127.0.0.1:4" }, images["b"]];
console.log(all.map((x) => x.type + ":" + x.id).join(","));
console.log(JSON.stringify(all[0]));

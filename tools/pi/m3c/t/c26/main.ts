// A typed request object (an interface written in another order) handed through an options object as unknown, then JSON.stringify.
interface Base {
  messages: { role: string; content: string }[];
  model: string;
  max_completion_tokens?: number | null;
  stream?: boolean | null;
  stream_options?: { include_usage?: boolean } | null;
  temperature?: number | null;
}
interface Streaming extends Base {
  stream: true;
}
type Opts = { body?: unknown; method?: string; stream?: boolean; maxRetries?: number };
function enc(o: Opts): string {
  return JSON.stringify(o.body);
}
function post(path: string, opts: Opts): string {
  return path + " " + enc(opts);
}
function create(body: Base, options?: Opts): string {
  return post("/chat/completions", { body, ...options, stream: body.stream ?? false });
}
const params: Streaming = {
  model: "m",
  messages: [{ role: "user", content: "hi" }],
  stream: true,
  stream_options: { include_usage: true },
  max_completion_tokens: 256,
};
console.log(create(params, { maxRetries: 0 }));
console.log(create({ ...params, model: "nope" }, { maxRetries: 0 }));
console.log(JSON.stringify(params));

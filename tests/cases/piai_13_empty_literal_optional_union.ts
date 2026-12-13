// An empty object literal whose contextual type is a union of object types with only optional fields (the openai SDK's
// `stream(id, query: EventStreamParams | RequestOptions | undefined = {}, options?)`): every member fits, and they all describe the
// same empty JavaScript object. tsn used to stop ("cannot tell which member of the union the literal is").
interface StreamParams { include_obfuscation?: boolean }
interface ReqOptions { timeout?: number; headers?: Record<string, string> }
class Events {
  stream(id: string, options?: ReqOptions): string;
  stream(id: string, query: StreamParams | undefined, options: ReqOptions | undefined): string;
  stream(id: string, query: StreamParams | ReqOptions | undefined = {}, options?: ReqOptions): string {
    if (options === undefined && query !== undefined && ("timeout" in query || "headers" in query)) {
      options = query as ReqOptions;
      query = {};
    }
    return id + " " + (query === undefined ? "-" : JSON.stringify(query)) + " " + (options === undefined ? "-" : JSON.stringify(options));
  }
}
const e = new Events();
console.log(e.stream("a"));
console.log(e.stream("b", { timeout: 5 }));
console.log(e.stream("c", { include_obfuscation: false }, { timeout: 7, headers: { x: "1" } }));

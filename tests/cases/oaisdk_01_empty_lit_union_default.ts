// openai SDK resources/beta/agents/sessions/events.ts: an overload implementation whose parameter is a union of two
// all-optional object types with `= {}` as default, later cast to one member (`as` is a checked entry, src/codegen/trust.rs). The
// empty literal fits both members (src/codegen/grpamb.rs). (The SDK tests `arguments.length < 3`; here the third argument.)
interface StreamParams { after?: string; limit?: number }
interface ReqOptions { timeout?: number; query?: Record<string, string> }

function stream(id: string, query: StreamParams | ReqOptions | undefined = {}, options?: ReqOptions): string {
  if (options === undefined) {
    options = query as ReqOptions | undefined;
    query = {};
  }
  query = query as StreamParams | undefined;
  const q = query ?? {};
  return `${id} after=${q.after} limit=${q.limit} timeout=${options?.timeout} in=${"after" in q} ${"limit" in q} ${JSON.stringify(q)}`;
}

console.log(stream("a"));
console.log(stream("b", { timeout: 5 }));
console.log(stream("c", { after: "x", limit: 3 }, { timeout: 7 }));
console.log(stream("d", undefined, undefined));
const pick = (s: boolean): StreamParams | ReqOptions => (s ? {} : { timeout: 1 });
console.log(JSON.stringify(pick(true)), JSON.stringify(pick(false)), "timeout" in pick(true), "timeout" in pick(false));
function only(o: StreamParams | ReqOptions = {}): ReqOptions { return o as ReqOptions; }
function only2(o: StreamParams | ReqOptions = {}): StreamParams { return o as StreamParams; }
console.log(JSON.stringify(only()), only().timeout, JSON.stringify(only2()), only2().after);
const both: (StreamParams | ReqOptions)[] = [{}, { after: "1" }, { timeout: 2 }, {}];
console.log(both.map((b) => ("after" in b ? "S" : "timeout" in b ? "R" : "-") + JSON.stringify(b)).join(" "));

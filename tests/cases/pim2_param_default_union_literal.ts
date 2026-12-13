// A union-typed parameter default `= {}` fitting several members (the openai SDK's beta agents events.ts: `query: EventStreamParams |
// RequestOptions | undefined = {}`). Was pim2_u06's case (a runtime stop) until w-oaisdk's grpamb made the literal compile; the output is Node's.
interface StreamParams { after?: string; limit?: number }
interface Options { timeout?: number; headers?: string[] }
class Events {
  stream(id: string, query: StreamParams | Options | undefined = {}, extra?: Options): string {
    const q = query as StreamParams;
    return `${id}:${q.after ?? "-"}:${extra?.timeout ?? 0}`;
  }
}
const ev = new Events();
console.log(ev.stream("s1", { after: "e5" }, { timeout: 3 }));
console.log(ev.stream("s2", { after: "e6" }));
console.log("before");
console.log(ev.stream("s3"));
console.log("not reached");

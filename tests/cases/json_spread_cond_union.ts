// A conditional spread at the end of a literal whose type is a union of object types (pi's MCP client sends
// `{ jsonrpc, method, ...(params === undefined ? {} : { params }) }` as a JsonRpcMessage).
type Id = string | number;
interface Req { jsonrpc: "2.0"; id: Id; method: string; params?: unknown; }
interface Note { jsonrpc: "2.0"; method: string; params?: unknown; }
interface ErrObj { code: number; message: string; data?: unknown; }
interface Ok { jsonrpc: "2.0"; id: Id; result: unknown; }
interface Fail { jsonrpc: "2.0"; id: Id; error: ErrObj; }
type Msg = Req | Note | Ok | Fail;
const out: string[] = [];
function send(m: Msg): void { out.push(JSON.stringify(m)); }
function notify(method: string, params: Record<string, unknown> | undefined): void {
  send({ jsonrpc: "2.0", method, ...(params === undefined ? {} : { params }) });
}
function request(id: number, method: string, params: unknown): void {
  send({ jsonrpc: "2.0", id, method, ...(params === undefined ? {} : { params }) });
}
function errIn(body: string): ErrObj | undefined {
  const p: unknown = JSON.parse(body);
  if (typeof p !== "object" || p === null) return undefined;
  const { code, message, data } = p as Record<string, unknown>;
  if (typeof code !== "number" || typeof message !== "string") return undefined;
  return { code, message, ...(data === undefined ? {} : { data }) };
}
notify("a", undefined);
notify("b", { x: 1, y: [2] });
request(1, "c", undefined);
request(2, "d", [1]);
send({ jsonrpc: "2.0", id: 3, result: { r: 1 } });
const e = errIn('{"data":7,"message":"m","code":-1}');
if (e) send({ jsonrpc: "2.0", id: "4", error: e });
const e2 = errIn('{"message":"m","code":-2}');
if (e2) send({ jsonrpc: "2.0", id: 5, error: e2 });
console.log(out.join("\n"));

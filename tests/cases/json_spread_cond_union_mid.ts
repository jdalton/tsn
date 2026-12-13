// A conditional spread in the middle of a union-typed literal, out of the variant's declaration order: the object's key
// order (with or without the spread key) is registered and JSON output follows it like Node.
interface Req { jsonrpc: "2.0"; id: number; method: string; params?: unknown; }
interface Ok { jsonrpc: "2.0"; id: number; result: unknown; }
type Msg = Req | Ok;
const out: string[] = [];
function send(m: Msg): void { out.push(JSON.stringify(m)); }
function a(id: number, params: unknown): void { send({ jsonrpc: "2.0", ...(params === undefined ? {} : { params }), id, method: "a" }); }
function b(id: number, params: unknown): void { send({ method: "b", jsonrpc: "2.0", id, ...(params !== undefined && { params }) }); }
a(1, undefined); a(2, { k: [1, 2] }); b(3, undefined); b(4, "x");
send({ jsonrpc: "2.0", id: 5, method: "c" });
send({ id: 6, jsonrpc: "2.0", result: null });
console.log(out.join("\n"));

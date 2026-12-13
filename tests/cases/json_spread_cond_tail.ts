// A literal that adds an optional field through a conditional spread at its end (pi's MCP client: `{ jsonrpc, method,
// ...(params === undefined ? {} : { params }) }`): the spread adds a key in declaration order or nothing, so JSON output order is provable.
interface Note { jsonrpc: "2.0"; method: string; params?: unknown; }
interface ErrObj { code: number; message: string; data?: unknown; }
function send(m: Note): void { console.log(JSON.stringify(m)); }
function notify(method: string, params: Record<string, unknown> | undefined): void {
  send({ jsonrpc: "2.0", method, ...(params === undefined ? {} : { params }) });
}
function errIn(code: number, message: string, data: unknown): ErrObj {
  return { code, message, ...(data === undefined ? {} : { data }) };
}
function errIn2(code: number, message: string, data: unknown): ErrObj {
  return { code, message, ...(data !== undefined && { data }) };
}
notify("a", undefined);
notify("b", { x: 1, y: [2] });
console.log(JSON.stringify(errIn(1, "m", undefined)), JSON.stringify(errIn(2, "n", { z: "q" })));
console.log(JSON.stringify(errIn2(3, "o", undefined)), JSON.stringify(errIn2(4, "p", 5)));

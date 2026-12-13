// node:net: out-of-range / non-integer port synchronously throws RangeError ERR_SOCKET_BAD_PORT (previously htons truncated it and silently bound to another port);
// peer RST while reading: the error's message is "read ECONNRESET" (socket error format, not the fs kind).
import { createServer, connect } from "node:net";

function tryIt(name: string, f: () => void): void {
  try { f(); console.log(name, "no throw"); } catch (e) { const x = e as NodeJS.ErrnoException; console.log(name, x.name, x.code, x.message); }
}

tryIt("listen 70000", () => { createServer(() => {}).listen(70000, "127.0.0.1"); });
tryIt("listen -1", () => { createServer(() => {}).listen(-1, "127.0.0.1"); });
tryIt("listen 1.5", () => { createServer(() => {}).listen(1.5, "127.0.0.1"); });
tryIt("connect 70000", () => { connect(70000, "127.0.0.1"); });

const s = createServer((sock) => {
  sock.on("error", (e: NodeJS.ErrnoException) => console.log("server sock error", e.code, e.errno, e.syscall, JSON.stringify(e.message)));
  sock.on("close", (h) => { console.log("server sock close", h); s.close(); });
});
s.listen(0, "127.0.0.1", () => {
  const c = connect((s.address() as { port: number }).port, "127.0.0.1", () => {
    c.write("x");
    setTimeout(() => c.resetAndDestroy(), 50);
  });
  c.on("error", () => {});
});

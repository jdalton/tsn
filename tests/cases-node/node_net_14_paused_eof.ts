// A paused socket reading the peer's FIN: Node first delivers the buffered data, then fires end (while paused it fires neither data nor end).
// Adding a data listener after an explicit pause() does not automatically resume flow; wait for resume().
import { createServer, connect } from "node:net";

const server = createServer((sock) => {
  sock.pause();
  sock.on("end", () => { console.log("end"); sock.end(); });
  sock.on("close", () => { console.log("server close"); server.close(); });
  setTimeout(() => {
    console.log("attach");
    sock.on("data", (d) => console.log("data", d.toString()));
  }, 150);
  setTimeout(() => {
    console.log("resume");
    sock.resume();
  }, 300);
});
server.listen(0, "127.0.0.1", () => {
  const port = (server.address() as { port: number }).port;
  const c = connect(port, "127.0.0.1", () => { c.end("hello"); });
  c.on("data", () => {});
  c.on("close", () => {});
});

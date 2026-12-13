// end(large data): the kernel buffer can't hold it all at once, the rest waits for writability and is then written, only then FIN is sent; the peer receives all bytes and end.
// Also the case of many small writes piled up in the user buffer (under write backpressure, don't re-copy the whole buffer each time).
import { createServer, connect } from "node:net";

const BIG = 8 * 1024 * 1024;
const server = createServer((sock) => {
  sock.on("error", (e) => console.log("server error", e.message));
  sock.end(Buffer.alloc(BIG, 97));
});
server.listen(0, "127.0.0.1", () => {
  const port = (server.address() as { port: number }).port;
  const c = connect(port, "127.0.0.1", () => {});
  let n = 0;
  c.on("data", (d) => { n += d.length; });
  c.on("end", () => {
    console.log("client got", n, n === BIG);
    // Second round: the client writes 20000 small chunks in a row
    const server2 = createServer((s2) => {
      let m = 0;
      s2.on("data", (d) => { m += d.length; });
      s2.on("end", () => { console.log("server2 got", m); server2.close(); });
    });
    server2.listen(0, "127.0.0.1", () => {
      const p2 = (server2.address() as { port: number }).port;
      const c2 = connect(p2, "127.0.0.1", () => {
        const piece = Buffer.alloc(1024, 98);
        let falses = 0;
        for (let i = 0; i < 20000; i++) if (!c2.write(piece)) falses++;
        console.log("some writes returned false", falses > 0);
        c2.end();
      });
    });
    server.close();
  });
});

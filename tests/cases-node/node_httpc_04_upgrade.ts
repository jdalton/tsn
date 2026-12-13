// node:http client 'upgrade': a request with Connection: Upgrade gets a 101 from the server's 'upgrade' handler;
// the client receives (res, socket, head) with the bytes after the headers, then both sides talk over the raw socket.
import * as http from "node:http";
import type { AddressInfo } from "node:net";

async function main(): Promise<void> {
  const server = http.createServer((req, res) => res.end("no upgrade"));
  server.on("upgrade", (req, socket, head) => {
    console.log("server upgrade", req.headers["upgrade"], head.length);
    socket.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: echo\r\nConnection: Upgrade\r\n\r\nfirst-bytes");
    socket.on("data", (d: Buffer) => {
      socket.write("echo:" + d.toString());
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as AddressInfo).port;

  await new Promise<void>((resolve) => {
    const req = http.request({ host: "127.0.0.1", port, path: "/up", headers: { Connection: "Upgrade", Upgrade: "echo" } });
    req.on("upgrade", (res, socket, head) => {
      console.log("client upgrade", res.statusCode, res.headers["upgrade"], JSON.stringify(head.toString()));
      socket.once("data", (d: Buffer) => {
        console.log("client got", d.toString());
        socket.destroy();
        resolve();
      });
      socket.write("ping");
    });
    req.on("close", () => console.log("req close"));
    req.end();
  });

  server.close();
}

main();

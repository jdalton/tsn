// node:net's socket.address() is the local address (getsockname), not the peer. The socket accepted by the server
// has its local port equal to the listening port; the client socket's local port is a system-assigned ephemeral port (not equal to the server port).
import { createServer, connect, type AddressInfo } from "node:net";

async function main(): Promise<void> {
  let serverPort = 0;
  const server = createServer((sock) => {
    const a = sock.address() as AddressInfo;
    console.log("server-side", a.port === serverPort, a.address, a.family);
    sock.end();
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  serverPort = addr.port;
  await new Promise<void>((resolve, reject) => {
    const c = connect(serverPort, "127.0.0.1", () => {
      const a = c.address() as AddressInfo;
      console.log("client-side", a.port !== serverPort, a.address, a.family);
    });
    c.on("error", reject);
    c.on("close", () => resolve());
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();

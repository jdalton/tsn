// node:net's close event carries hadError: false for a normal close, true when destroyed by an error (connect refused).
import { createServer, connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((sock) => {
    sock.end("hi");
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr.port, "127.0.0.1");
    c.on("data", () => {});
    c.on("close", (hadError) => {
      console.log("normal", hadError);
      resolve();
    });
    c.on("error", reject);
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));

  await new Promise<void>((resolve) => {
    const c = connect(1, "127.0.0.1");
    c.on("error", () => {});
    c.on("close", (hadError) => {
      console.log("refused", hadError);
      resolve();
    });
  });
}

main();

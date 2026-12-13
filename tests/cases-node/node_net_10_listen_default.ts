// node:net's default host: listen(port) binds :: (dual-stack), connect(port) uses localhost,
// connect(port, "localhost") tries getaddrinfo entries one by one (tries 127.0.0.1 if ::1 fails).
import { createServer, connect } from "node:net";

async function main(): Promise<void> {
  const s1 = createServer(() => {});
  await new Promise<void>((resolve, reject) => {
    s1.once("error", reject);
    s1.listen(0, resolve);
  });
  const a1 = s1.address();
  if (a1 === null || typeof a1 === "string") throw new Error("no address");
  console.log("listen-no-host", a1.address, a1.family, a1.port > 0);
  await new Promise<void>((resolve) => s1.close(() => resolve()));

  const s2 = createServer((sock) => {
    sock.write("ok");
    sock.end();
  });
  await new Promise<void>((resolve, reject) => {
    s2.once("error", reject);
    s2.listen(0, "127.0.0.1", resolve);
  });
  const addr2 = s2.address();
  if (addr2 === null || typeof addr2 === "string") throw new Error("no address");

  await new Promise<void>((resolve, reject) => {
    const c = connect(addr2.port);
    let got = "";
    c.on("data", (d) => { got += d.toString(); });
    c.on("close", () => {
      console.log("connect-default", got);
      resolve();
    });
    c.on("error", reject);
  });

  await new Promise<void>((resolve, reject) => {
    const c = connect(addr2.port, "localhost");
    let got = "";
    c.on("data", (d) => { got += d.toString(); });
    c.on("close", () => {
      console.log("connect-localhost", got);
      resolve();
    });
    c.on("error", reject);
  });

  await new Promise<void>((resolve) => s2.close(() => resolve()));
}

main();

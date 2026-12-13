// node:net's pause/resume: the socket starts paused, flowing only with a data listener or resume(); while paused it doesn't read.
import { createServer, connect } from "node:net";

async function main(): Promise<void> {
  // Connection 1: paused at first, data arriving with no data listener is not read yet, arrives only after resume().
  const server = createServer((sock) => {
    sock.write("hello");
    setTimeout(() => sock.end(), 200);
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr.port, "127.0.0.1");
    let got = "";
    c.on("connect", () => {
      setTimeout(() => {
        console.log("before", JSON.stringify(got));
        c.resume();
        c.on("data", (d) => { got += d.toString(); });
      }, 60);
    });
    c.on("close", () => {
      console.log("after", JSON.stringify(got));
      resolve();
    });
    c.on("error", reject);
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));

  // Connection 2: pause() stops it, resume() continues.
  const server2 = createServer((sock) => {
    sock.write("abc");
    setTimeout(() => sock.write("def"), 100);
    setTimeout(() => sock.end(), 250);
  });
  await new Promise<void>((resolve, reject) => {
    server2.once("error", reject);
    server2.listen(0, "127.0.0.1", resolve);
  });
  const addr2 = server2.address();
  if (addr2 === null || typeof addr2 === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr2.port, "127.0.0.1");
    let got = "";
    let paused = false;
    c.on("data", (d) => {
      got += d.toString();
      if (got === "abc" && !paused) {
        paused = true;
        c.pause();
        console.log("paused", JSON.stringify(got));
        setTimeout(() => c.resume(), 60);
      }
    });
    c.on("close", () => {
      console.log("final", JSON.stringify(got));
      resolve();
    });
    c.on("error", reject);
  });
  await new Promise<void>((resolve) => server2.close(() => resolve()));
}

main();

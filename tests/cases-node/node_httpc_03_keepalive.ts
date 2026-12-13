// node:http client keep-alive: an Agent({ keepAlive: true, maxSockets: 1 }) reuses its socket for sequential and
// queued requests (req.reusedSocket, the server's view of remote ports), freeSockets after the responses, the
// default agent's Connection header, agent.destroy(); the response 'timeout' through req.setTimeout.
import * as http from "node:http";
import type { AddressInfo } from "node:net";

async function main(): Promise<void> {
  const ports: number[] = [];
  const server = http.createServer((req, res) => {
    ports.push(req.socket.remotePort ?? 0);
    if (req.url === "/slow") {
      setTimeout(() => res.end("slow"), 300);
      return;
    }
    res.end("ok " + req.url + " " + req.headers["connection"]);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as AddressInfo).port;

  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  const get = (path: string): Promise<string> => new Promise((resolve) => {
    const req = http.get({ host: "127.0.0.1", port, path, agent }, (res) => {
      let b = "";
      res.on("data", (c: Buffer) => { b += c.toString(); });
      res.on("end", () => resolve(b + " reused=" + req.reusedSocket));
    });
  });

  console.log(await get("/1"));
  console.log(await get("/2"));
  // three at once with maxSockets 1: queued on the agent
  const all = await Promise.all([get("/3"), get("/4"), get("/5")]);
  console.log(all.join(" | "));
  console.log("same socket", ports.every((p) => p === ports[0]), ports.length);
  await new Promise<void>((r) => setTimeout(r, 20));
  console.log("free", Object.keys(agent.freeSockets).length, Object.keys(agent.sockets).length);
  agent.destroy();

  // default agent (keep-alive in Node 20+)
  const body = await new Promise<string>((resolve) => {
    http.get({ host: "127.0.0.1", port, path: "/default" }, (res) => {
      let b = "";
      res.on("data", (c: Buffer) => { b += c.toString(); });
      res.on("end", () => resolve(b));
    });
  });
  console.log(body);

  // request timeout
  await new Promise<void>((resolve) => {
    const req = http.get({ host: "127.0.0.1", port, path: "/slow", agent: false });
    req.setTimeout(100, () => {
      console.log("timeout fired");
      req.destroy();
    });
    req.on("error", (e: NodeJS.ErrnoException) => console.log("timeout error", e.code, e.message));
    req.on("close", () => resolve());
  });

  server.closeAllConnections();
  server.close();
}

main();

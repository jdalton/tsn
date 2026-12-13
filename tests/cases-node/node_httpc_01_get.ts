// node:http client: http.get / http.request against a local server — status, selected response headers, body read
// with 'data' / 'end', the request headers the server sees (Host with the port, Connection), a POST with a body
// (Content-Length and chunked), a URL-string request with a query.
import * as http from "node:http";
import type { AddressInfo } from "node:net";

function listen(server: http.Server): Promise<number> {
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve((server.address() as AddressInfo).port)));
}

function collect(res: http.IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = "";
    res.setEncoding("utf8");
    res.on("data", (c: string) => { body += c; });
    res.on("end", () => resolve(body));
  });
}

async function main(): Promise<void> {
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c: Buffer) => { body += c.toString(); });
    req.on("end", () => {
      const seen = [req.method, req.url, req.headers["host"] === undefined ? "nohost" : "host-ok",
        String(req.headers["connection"]), String(req.headers["content-length"]), String(req.headers["transfer-encoding"]),
        String(req.headers["x-test"])].join(" ");
      res.setHeader("X-Reply", "yes");
      res.writeHead(201, { "Content-Type": "text/plain" });
      res.end("seen: " + seen + " body=" + body);
    });
  });
  const port = await listen(server);

  // 1. http.get with options
  await new Promise<void>((resolve) => {
    http.get({ host: "127.0.0.1", port, path: "/a?x=1", headers: { "X-Test": "t1" } }, async (res) => {
      console.log("1 status", res.statusCode, res.statusMessage, res.httpVersion);
      console.log("1 headers", res.headers["content-type"], res.headers["x-reply"]);
      console.log("1 body", await collect(res));
      resolve();
    });
  });

  // 2. http.request POST with Content-Length
  await new Promise<void>((resolve) => {
    const payload = "hello=world";
    const req = http.request({ host: "127.0.0.1", port, path: "/post", method: "post",
      headers: { "Content-Length": payload.length } }, async (res) => {
      console.log("2 status", res.statusCode);
      console.log("2 body", await collect(res));
      resolve();
    });
    console.log("2 method/path", req.method, req.path);
    req.write(payload);
    req.end();
  });

  // 3. chunked request body (no Content-Length)
  await new Promise<void>((resolve) => {
    const req = http.request({ host: "127.0.0.1", port, path: "/chunked", method: "PUT" }, async (res) => {
      console.log("3 body", await collect(res));
      resolve();
    });
    req.write("part1,");
    req.write("part2");
    req.end(",end");
  });

  // 4. URL string
  await new Promise<void>((resolve) => {
    http.get(`http://127.0.0.1:${port}/url/path?q=2`, async (res) => {
      console.log("4 body", await collect(res));
      resolve();
    });
  });

  // 5. 'response' listener added later, 'finish' and 'close' order
  await new Promise<void>((resolve) => {
    const req = http.request({ host: "127.0.0.1", port, path: "/events" });
    const order: string[] = [];
    req.on("socket", () => order.push("socket"));
    req.on("finish", () => order.push("finish"));
    req.on("response", (res) => {
      order.push("response " + res.statusCode);
      res.on("end", () => order.push("end"));
      res.resume();
    });
    req.on("close", () => {
      order.push("close");
      console.log("5 order", order.join(","));
      resolve();
    });
    req.end();
  });

  server.close();
}

main();

// node:http client options: socketPath (Unix socket), HEAD and 304 (no body), agent: false (Connection: close),
// options in a variable typed http.RequestOptions, a createConnection option, auth (Basic header), Expect: 100-continue with 'continue' / 'information', array header
// values and rawHeaders, setHeader / getHeader / removeHeader before sending.
import * as http from "node:http";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import * as fs from "node:fs";
import type { AddressInfo } from "node:net";

function body(res: http.IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let b = "";
    res.on("data", (c: Buffer) => { b += c.toString(); });
    res.on("end", () => resolve(b));
  });
}

async function main(): Promise<void> {
  const handler = (req: http.IncomingMessage, res: http.ServerResponse): void => {
    if (req.url === "/304") {
      res.writeHead(304);
      res.end();
      return;
    }
    res.setHeader("Set-Cookie", ["a=1", "b=2"]);
    res.setHeader("X-Multi", "v");
    res.end(`${req.method} ${req.url} conn=${req.headers["connection"]} auth=${req.headers["authorization"]} x=${req.headers["x-list"]} y=${req.headers["x-removed"]}`);
  };
  const server = http.createServer(handler);
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as AddressInfo).port;

  // HEAD and 304
  await new Promise<void>((resolve) => {
    http.request({ host: "127.0.0.1", port, method: "HEAD", path: "/head" }, async (res) => {
      console.log("HEAD", res.statusCode, JSON.stringify(await body(res)), res.headers["content-length"]);
      resolve();
    }).end();
  });
  await new Promise<void>((resolve) => {
    http.get({ host: "127.0.0.1", port, path: "/304" }, async (res) => {
      console.log("304", res.statusCode, JSON.stringify(await body(res)));
      resolve();
    });
  });

  // agent: false, auth, header manipulation, rawHeaders
  await new Promise<void>((resolve) => {
    const req = http.request({ host: "127.0.0.1", port, path: "/opts", agent: false, auth: "user:pa ss" }, async (res) => {
      console.log("opts", await body(res));
      console.log("cookies", JSON.stringify(res.headers["set-cookie"]));
      console.log("raw", res.rawHeaders.filter((h, i) => i % 2 === 0).join(","));
      resolve();
    });
    req.setHeader("X-List", ["p", "q"]);
    req.setHeader("X-Removed", "r");
    console.log("getHeader", JSON.stringify(req.getHeader("x-list")), req.hasHeader("x-removed"));
    req.removeHeader("X-Removed");
    console.log("names", req.getHeaderNames().join(","));
    req.end();
  });

  // options held in a variable typed http.RequestOptions
  await new Promise<void>((resolve) => {
    const opts: http.RequestOptions = { host: "127.0.0.1", port, path: "/var", method: "GET", headers: { "X-List": "v" } };
    http.request(opts, async (res) => {
      console.log("var", await body(res));
      resolve();
    }).end();
  });

  // createConnection (typed by @types/node's ClientRequestArgs)
  await new Promise<void>((resolve) => {
    let used = 0;
    const req = http.request({
      host: "127.0.0.1", port, path: "/cc",
      createConnection: (opts) => {
        used++;
        return net.connect({ host: "127.0.0.1", port });
      },
    }, async (res) => {
      console.log("createConnection", used, await body(res));
      resolve();
    });
    req.end();
  });

  // Expect: 100-continue
  await new Promise<void>((resolve) => {
    const req = http.request({ host: "127.0.0.1", port, path: "/expect", method: "POST",
      headers: { Expect: "100-continue", "Content-Length": 3 } }, async (res) => {
      console.log("expect", await body(res));
      resolve();
    });
    req.on("information", (info) => console.log("information", info.statusCode, info.statusMessage));
    req.on("continue", () => {
      console.log("continue");
      req.end("abc");
    });
  });
  server.close();

  // socketPath
  const sock = path.join(os.tmpdir(), `tsn-httpc-${process.pid}.sock`);
  try { fs.unlinkSync(sock); } catch {}
  const userver = http.createServer(handler);
  await new Promise<void>((r) => userver.listen(sock, () => r()));
  await new Promise<void>((resolve) => {
    http.get({ socketPath: sock, path: "/unix" }, async (res) => {
      console.log("unix", res.statusCode, await body(res));
      resolve();
    });
  });
  userver.close();
}

main();

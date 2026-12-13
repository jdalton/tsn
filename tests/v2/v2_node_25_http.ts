// node:http: a server and client over 127.0.0.1: request/response headers, a POST body, chunked and Content-Length
// framing, http.get, keep-alive with an Agent, a 400 for a malformed request, header validation errors, METHODS /
// STATUS_CODES, and an idle socket timeout (the unref'd idle timer must not keep the process alive).
import * as http from "node:http";
import { connect } from "node:net";

function collect(res: http.IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = "";
    res.setEncoding("utf8");
    res.on("data", (d: string) => (body += d));
    res.on("end", () => resolve(body));
  });
}

function raw(port: number, text: string): Promise<string> {
  return new Promise((resolve) => {
    const c = connect(port, "127.0.0.1", () => c.write(text));
    let out = "";
    c.on("data", (d) => (out += d.toString("latin1")));
    c.on("close", () => resolve(out));
  });
}

async function main(): Promise<void> {
  console.log(http.METHODS.includes("PATCH"), http.STATUS_CODES[404], http.STATUS_CODES[418]);
  try {
    http.validateHeaderName("bad name");
  } catch (e) {
    console.log((e as { code: string }).code);
  }
  try {
    http.validateHeaderValue("x", "a\nb");
  } catch (e) {
    console.log((e as { code: string }).code);
  }

  const seen: string[] = [];
  const server = http.createServer((req, res) => {
    seen.push(req.method + " " + req.url + " " + req.httpVersion + " " + req.headers["x-test"]);
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (d: string) => (body += d));
    req.on("end", () => {
      if (req.url === "/chunked") {
        res.setHeader("X-Kind", ["a", "b"]);
        res.write("part1,");
        res.end("part2");
        return;
      }
      res.writeHead(201, "Made", { "Content-Type": "text/plain", "Content-Length": Buffer.byteLength("got:" + body) });
      res.end("got:" + body);
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;

  const post = await new Promise<string>((resolve, reject) => {
    const req = http.request({ port, host: "127.0.0.1", method: "POST", path: "/p?q=1", headers: { "X-Test": "yes" } }, (res) => {
      console.log("post", res.statusCode, res.statusMessage, res.headers["content-type"], res.headers["content-length"]);
      collect(res).then(resolve);
    });
    req.on("error", reject);
    req.write("hello ");
    req.end("world");
  });
  console.log("post body", post);

  const chunked = await new Promise<string>((resolve) => {
    http.get(`http://127.0.0.1:${port}/chunked`, (res) => {
      console.log("get", res.statusCode, res.headers["transfer-encoding"], res.headers["x-kind"]);
      collect(res).then(resolve);
    });
  });
  console.log("get body", chunked);

  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  const sockets = new Set<unknown>();
  for (const path of ["/k1", "/k2"]) {
    await new Promise<void>((resolve) => {
      http.get({ port, host: "127.0.0.1", path, agent }, (res) => {
        sockets.add(res.socket);
        collect(res).then(() => resolve());
      });
    });
  }
  console.log("keep-alive sockets", sockets.size);
  agent.destroy();

  const bad = await raw(port, "NONSENSE\r\n\r\n");
  console.log("bad", bad.split("\r\n")[0]);
  const h10 = await raw(port, "GET /old HTTP/1.0\r\n\r\n");
  console.log("h10", h10.split("\r\n")[0], /Connection: close/i.test(h10), h10.endsWith("got:"));

  console.log(seen.join(" | "));
  server.close(() => console.log("closed"));

  // an idle timeout on a server socket: 'timeout' fires; the timer itself does not hold the loop open
  const idle = http.createServer(() => {});
  idle.setTimeout(30, (s) => {
    console.log("idle timeout");
    s.destroy();
    idle.close(() => console.log("idle closed"));
  });
  idle.listen(0, "127.0.0.1", () => {
    connect((idle.address() as { port: number }).port, "127.0.0.1").on("close", () => console.log("client saw close"));
  });
}
main();

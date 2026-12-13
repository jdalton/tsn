// Regression tests for node:http, node:net, node:stream async iteration, Buffer slab pool, and node:sqlite fast paths.
import * as http from "node:http";
import * as net from "node:net";
import { Readable } from "node:stream";
import { DatabaseSync } from "node:sqlite";

function reqHttp(
  port: number,
  opts: http.RequestOptions,
  body?: string | Buffer | string[],
): Promise<{ status: number; headers: http.IncomingHttpHeaders; trailers: Record<string, string | undefined>; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, ...opts }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (c: Buffer) => chunks.push(c));
      res.on("end", () => {
        resolve({
          status: res.statusCode ?? 0,
          headers: res.headers,
          trailers: res.trailers,
          body: Buffer.concat(chunks).toString("utf8"),
        });
      });
      res.on("error", reject);
    });
    req.on("error", reject);
    if (Array.isArray(body)) {
      let i = 0;
      const step = (): void => {
        if (i < body.length) {
          req.write(body[i++]);
          setTimeout(step, 2);
        } else {
          req.end();
        }
      };
      step();
    } else if (body !== undefined) {
      req.end(body);
    } else {
      req.end();
    }
  });
}

async function testSqliteFastPaths(): Promise<void> {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE items (id INTEGER PRIMARY KEY, cat TEXT, price REAL, note TEXT)");
  const ins = db.prepare("INSERT INTO items (cat, price, note) VALUES (?, ?, ?)");
  ins.run("books", 10, "a");
  ins.run("books", 20.5, "b");
  ins.run("books", 30, null);
  ins.run("tools", 99, "héllo");

  const list = db.prepare("SELECT id, cat, price, note FROM items WHERE cat = ? ORDER BY id LIMIT ?");
  const byId = db.prepare("SELECT id, cat, price, note FROM items WHERE id = ?");
  const tp = db.prepare("SELECT typeof(?) AS t, ? AS v");

  // Exercise repeated identical bindings (LIMIT ? memoization) and changing bindings
  const r1 = list.all("books", 2) as any[];
  const r2 = list.all("books", 2) as any[];
  const r3 = list.all("books", 1) as any[];
  const r4 = list.all("books", 3) as any[];
  const r5 = list.all("tools", 2) as any[];
  console.log("sql.lens", r1.length, r2.length, r3.length, r4.length, r5.length);
  console.log("sql.proto", Object.getPrototypeOf(r1[0]) === null, Object.keys(r1[0]).join(","));
  console.log("sql.vals", r4[0].id, r4[1].price, r4[2].note, r5[0].note);

  const g1 = byId.get(2) as any;
  const g2 = byId.get(2) as any;
  const gMiss = byId.get(999);
  console.log("sql.get", g1.id, g1.price, g2.id, gMiss);

  const t1 = tp.get(20, 20) as any;
  const t2 = tp.get(20, 20) as any;
  const t3 = tp.get(-0, 1.5) as any;
  console.log("sql.typeof", t1.t, t1.v, t2.t, t2.v, t3.t, t3.v);
  db.close();
}

async function testAsyncIteratorEdgeCases(): Promise<void> {
  const AsyncIterProto = Object.getPrototypeOf(Object.getPrototypeOf((async function* () {})()));
  const s1 = Readable.from(["x", "y", "z"]);
  const it1: any = s1[Symbol.asyncIterator]();
  console.log("iter.proto", it1.stream === s1, Object.getPrototypeOf(Object.getPrototypeOf(it1)) === AsyncIterProto);
  const out1: string[] = [];
  for await (const c of it1) {
    out1.push(String(c));
    if (c === "y") break;
  }
  await new Promise((r) => setTimeout(r, 5));
  console.log("iter.break", out1.join(","), s1.destroyed);

  const s2 = new Readable({ read() {} });
  s2.push("p1");
  s2.push("p2");
  s2.push("p3");
  const out2: string[] = [];
  for await (const c of s2.iterator({ destroyOnReturn: false })) {
    out2.push(c.toString());
    if (out2.length === 2) break;
  }
  console.log("iter.keep", out2.join(","), s2.destroyed);
  s2.destroy();
}

async function testHttpServerFastPaths(): Promise<void> {
  const events: string[] = [];
  let seenCustomSocketData = 0;

  const server = http.createServer(async (req, res) => {
    const u = req.url ?? "/";
    if (u === "/fast-utf8") {
      const order: string[] = [];
      order.push("hs0:" + res.headersSent);
      res.prependListener("finish", () => order.push("prep-finish:" + res.writableFinished));
      res.on("finish", () => order.push("finish:" + res.listenerCount("finish")));
      res.on("prefinish", () => order.push("prefinish"));
      res.on("close", () => events.push("close:" + order.join("|")));
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      order.push("hs1:" + res.headersSent);
      res.end(JSON.stringify({ msg: "héllo 🚀 세계", ok: true }), () => {
        order.push("endcb:" + res.writableFinished);
      });
      order.push("sync:" + res.writableEnded + ":" + res.writableFinished);
      return;
    }
    if (u === "/implicit") {
      res.setHeader("X-Mode", "implicit");
      res.end("implicit-héllo");
      return;
    }
    if (u === "/no-date-b64") {
      res.removeHeader("Date");
      res.writeHead(201, { "Content-Type": "text/plain" });
      res.end(Buffer.from("created-ok").toString("base64"), "base64");
      return;
    }
    if (u === "/buf-large") {
      const b = Buffer.alloc(20000, 0x61);
      res.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": b.length });
      res.end(b);
      return;
    }
    if (u === "/204") {
      res.writeHead(204);
      res.end();
      return;
    }
    if (u === "/post-iter") {
      const dec = new TextDecoder();
      let text = "";
      for await (const chunk of req) {
        text += dec.decode(chunk as Uint8Array, { stream: true });
      }
      text += dec.decode();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ len: text.length, text }));
      return;
    }
    if (u === "/stream-trailers") {
      res.writeHead(200, { "Transfer-Encoding": "chunked", Trailer: "X-Checksum" });
      res.cork();
      res.write("part1-");
      res.write(Buffer.from("part2"));
      res.uncork();
      res.addTrailers({ "X-Checksum": "sum-42" });
      res.end();
      return;
    }
    if (u === "/sock-spy") {
      req.socket.on("data", () => {
        seenCustomSocketData++;
      });
      res.end("spy-armed");
      return;
    }
    if (u.startsWith("/pipe/")) {
      const id = u.slice("/pipe/".length);
      if (id === "1") {
        setTimeout(() => {
          res.writeHead(200, { "Content-Type": "text/plain" });
          res.end("P1");
        }, 8);
      } else {
        res.writeHead(200, { "Content-Type": "text/plain" });
        res.end("P" + id);
      }
      return;
    }
    res.writeHead(404);
    res.end("not found");
  });

  server.on("upgrade", (req, socket, head) => {
    socket.write(
      "HTTP/1.1 101 Switching Protocols\r\n" +
      "Upgrade: demo\r\n" +
      "Connection: Upgrade\r\n\r\n" +
      "HEAD:" + head.toString("utf8"),
    );
    socket.end();
  });

  const clientErrors: string[] = [];
  server.on("clientError", (err: any, socket) => {
    clientErrors.push(`${err.code}:${Buffer.isBuffer(err.rawPacket) && err.rawPacket.length > 0}`);
    if (socket.writable) socket.end("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as net.AddressInfo).port;
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });

  // 1. Single-write UTF-8 + event ordering
  const rFast = await reqHttp(port, { path: "/fast-utf8", agent });
  await new Promise((r) => setTimeout(r, 10));
  console.log("http.fast", rFast.status, rFast.body, events.join(","));

  // 2. HEAD on fast path (_hasBody = false)
  const rHead = await reqHttp(port, { path: "/fast-utf8", method: "HEAD", agent });
  console.log("http.head", rHead.status, rHead.body.length);

  // 3. Implicit headers + multi-byte Content-Length
  const rImp = await reqHttp(port, { path: "/implicit", agent });
  console.log("http.implicit", rImp.status, rImp.headers["x-mode"], rImp.headers["content-length"], rImp.body, typeof rImp.headers["date"] === "string");

  // 4. Base64 encoding + removed Date header
  const rB64 = await reqHttp(port, { path: "/no-date-b64", agent });
  console.log("http.b64", rB64.status, rB64.headers["date"] === undefined, rB64.body);

  // 5. Larger >8KB response buffer (> stack scratch size) + 204 No Content
  const rBig = await reqHttp(port, { path: "/buf-large", agent });
  const r204 = await reqHttp(port, { path: "/204", agent });
  console.log("http.big204", rBig.status, rBig.body.length, r204.status, r204.body.length);

  // 6. POST Content-Length + POST chunked with split multi-byte UTF-8 sequence across chunks
  const rPostCL = await reqHttp(port, { path: "/post-iter", method: "POST", agent }, '{"hello":"world"}');
  const euro = Buffer.from("A€B", "utf8"); // € is 3 UTF-8 bytes: e2 82 ac
  const rPostChunked = await new Promise<string>((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path: "/post-iter", method: "POST", agent }, (res) => {
      let s = "";
      res.setEncoding("utf8");
      res.on("data", (d) => { s += d; });
      res.on("end", () => resolve(s));
    });
    req.on("error", reject);
    req.write(euro.subarray(0, 2));
    setTimeout(() => {
      req.write(euro.subarray(2));
      req.end();
    }, 3);
  });
  console.log("http.post", rPostCL.body, rPostChunked);

  // 7. Streaming cork/uncork + trailers
  const rTr = await reqHttp(port, { path: "/stream-trailers", agent });
  console.log("http.trailers", rTr.status, rTr.body, rTr.trailers["x-checksum"]);

  // 8. Custom socket 'data' listener disables direct __httpConsume cleanly on next keep-alive request
  const rSpy1 = await reqHttp(port, { path: "/sock-spy", agent });
  const rSpy2 = await reqHttp(port, { path: "/implicit", agent });
  console.log("http.spy", rSpy1.body, rSpy2.body, seenCustomSocketData > 0);
  agent.destroy();

  // 9. HTTP/1.1 keep-alive pipelining (3 requests in 1 write; #1 is async, #2 & #3 are sync -> must arrive in order P1, P2, P3)
  const pipeOut = await new Promise<string>((resolve, reject) => {
    const s = net.connect(port, "127.0.0.1", () => {
      s.write(
        "GET /pipe/1 HTTP/1.1\r\nHost: localhost\r\n\r\n" +
        "GET /pipe/2 HTTP/1.1\r\nHost: localhost\r\n\r\n" +
        "GET /pipe/3 HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n",
      );
    });
    let raw = "";
    s.setEncoding("utf8");
    s.on("data", (d) => { raw += d; });
    s.on("end", () => {
      const bodies = raw.split("\r\n\r\n").slice(1).map((part) => part.split("HTTP/1.1")[0].trim());
      resolve(bodies.join(","));
    });
    s.on("error", reject);
  });
  console.log("http.pipeline", pipeOut);

  // 10. Missing Host header in HTTP/1.1 -> 400 Bad Request
  const noHostStatus = await new Promise<string>((resolve, reject) => {
    const s = net.connect(port, "127.0.0.1", () => {
      s.write("GET /implicit HTTP/1.1\r\n\r\n");
    });
    let raw = "";
    s.setEncoding("utf8");
    s.on("data", (d) => { raw += d; });
    s.on("end", () => resolve(raw.split("\r\n")[0]));
    s.on("error", reject);
  });
  console.log("http.nohost", noHostStatus);

  // 11. Upgrade + trailing bodyHead bytes in same packet
  const upgOut = await new Promise<string>((resolve, reject) => {
    const s = net.connect(port, "127.0.0.1", () => {
      s.write("GET /up HTTP/1.1\r\nHost: localhost\r\nConnection: Upgrade\r\nUpgrade: demo\r\n\r\nhello-upgrade");
    });
    let raw = "";
    s.setEncoding("utf8");
    s.on("data", (d) => { raw += d; });
    s.on("end", () => resolve(raw.split("\r\n\r\n")[1]));
    s.on("error", reject);
  });
  console.log("http.upgrade", upgOut);

  // 12. Malformed HTTP request -> clientError with rawPacket
  await new Promise<void>((resolve) => {
    const s = net.connect(port, "127.0.0.1", () => {
      s.write("BAD REQUEST\r\nHost: localhost\r\n\r\n");
    });
    s.resume();
    s.on("close", () => resolve());
  });
  console.log("http.clientError", clientErrors.join(","));

  await new Promise<void>((resolve) => server.close(() => resolve()));
}

async function main(): Promise<void> {
  await testSqliteFastPaths();
  await testAsyncIteratorEdgeCases();
  await testHttpServerFastPaths();
}

main();

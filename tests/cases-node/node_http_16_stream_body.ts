// node:http request body is a stream: request fires once headers are received, the body is delivered as it arrives (large uploads are not buffered whole); Expect: 100-continue responds first with
// 100 Continue; other Expect returns 417; a large res.write returns false, then drain fires; data is not lost after req.pause() then resume;
// for await reads the request body.
import { createServer } from "node:http";
import { connect } from "node:net";

function client(port: number, steps: (c: ReturnType<typeof connect>, got: () => string) => void): Promise<string> {
  return new Promise((resolve) => {
    const c = connect(port, "127.0.0.1");
    let out = "";
    let done = false;
    const fin = (): void => { if (done) return; done = true; c.destroy(); resolve(out); };
    c.on("data", (d) => { out += d.toString("latin1"); });
    c.on("error", () => {});
    c.on("close", fin);
    c.on("connect", () => steps(c, () => out));
    setTimeout(fin, 3000);
  });
}

function show(o: string): string {
  return JSON.stringify(o.split("\r\n").filter((l) => !/^(date|connection|keep-alive):/i.test(l)).join("|").slice(0, 200));
}

const BIG = 8 * 1024 * 1024;

async function main(): Promise<void> {
  const server = createServer(async (req, res) => {
    if (req.url === "/count") {
      let n = 0;
      req.on("data", (d) => { n += d.length; });
      req.on("end", () => res.end("count " + n));
      return;
    }
    if (req.url === "/iter") {
      let n = 0;
      for await (const c of req) n += (c as Buffer).length;
      res.end("iter " + n);
      return;
    }
    if (req.url === "/pause") {
      let n = 0;
      req.pause();
      setTimeout(() => {
        req.on("data", (d) => { n += d.length; });
        req.on("end", () => res.end("pause " + n));
        req.resume();
      }, 200);
      return;
    }
    if (req.url === "/early") {
      console.log("early: request before body", req.complete);
      res.end("early");
      return;
    }
    if (req.url === "/bigres") {
      const ok = res.write(Buffer.alloc(1 << 20, 99));
      console.log("bigres write returned", ok);
      res.on("drain", () => { console.log("bigres drain"); res.end(); });
      return;
    }
    res.end("x");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;

  console.log("continue", show(await client(port, (c, got) => {
    c.write("POST /count HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\nExpect: 100-continue\r\n\r\n");
    const t = setInterval(() => {
      if (got().indexOf("100 Continue") >= 0) { clearInterval(t); c.write("abc"); }
    }, 20);
  })));
  console.log("expect-foo", show(await client(port, (c) => {
    c.write("POST /count HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\nExpect: foo\r\n\r\n");
  })));
  const body = Buffer.alloc(BIG, 97);
  for (const path of ["/count", "/iter", "/pause"]) {
    console.log(path, show(await client(port, (c) => {
      c.write("POST " + path + " HTTP/1.1\r\nHost: x\r\nContent-Length: " + BIG + "\r\n\r\n");
      c.end(body);
    })));
  }
  console.log("chunked-big", show(await client(port, (c) => {
    c.write("POST /count HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n");
    for (let i = 0; i < 64; i++) c.write((BIG / 64).toString(16) + "\r\n" + "b".repeat(BIG / 64) + "\r\n");
    c.end("0\r\n\r\n");
  })));
  console.log("early", show(await client(port, (c) => {
    c.write("POST /early HTTP/1.1\r\nHost: x\r\nContent-Length: 100\r\n\r\nabc");
  })));
  const big = await client(port, (c) => {
    c.write("GET /bigres HTTP/1.1\r\nHost: x\r\n\r\n");
  });
  console.log("bigres bytes", big.length - big.indexOf("\r\n\r\n") - 4);
  server.close(() => console.log("closed"));
}
main();

// node:http response header validation: a name that's not a token throws ERR_INVALID_HTTP_TOKEN, a value containing \r / \n / \0 throws
// ERR_INVALID_CHAR (message same as Node). Only compare each case's code and message.
import { createServer } from "node:http";
import { connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    const log: string[] = [];
    const t = (label: string, fn: () => void): void => {
      try {
        fn();
        log.push(label + ":ok");
      } catch (e) {
        const err = e as NodeJS.ErrnoException;
        log.push(label + ":" + err.code + ":" + err.message);
      }
    };
    t("crlf", () => { res.setHeader("X-A", "a\r\nb"); });
    t("nul", () => { res.setHeader("X-A", "a\0b"); });
    t("lf", () => { res.setHeader("X-A", "a\nb"); });
    t("name", () => { res.setHeader("X A", "v"); });
    t("empty", () => { res.setHeader("", "v"); });
    t("append", () => { res.appendHeader("X-A", "a\rb"); });
    t("wh-name", () => { res.writeHead(200, { "X A": "v" }); });
    t("wh-value", () => { res.writeHead(200, { "X-A": "a\rb" }); });
    t("num", () => { res.setHeader("X-N", 123); });
    res.setHeader("X-A", "good");
    res.end("ok");
    for (const line of log) console.log(line);
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");
  await new Promise<void>((resolve, reject) => {
    const c = connect(addr.port, "127.0.0.1");
    let out = "";
    c.on("data", (d) => { out += d.toString(); });
    c.on("close", () => {
      console.log(out.split("\r\n")[0]);
      console.log(out.split("\r\n\r\n")[1]);
      resolve();
    });
    c.on("error", reject);
    c.on("connect", () => {
      c.write("GET / HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n");
    });
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();

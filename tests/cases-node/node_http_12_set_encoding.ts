// node:http's req.setEncoding("utf8"): after this, the data event gives a string (not a Buffer),
// multibyte characters across chunks are reassembled correctly with StringDecoder.
import { createServer } from "node:http";
import { connect } from "node:net";

async function main(): Promise<void> {
  const server = createServer((req, res) => {
    req.setEncoding("utf8");
    const parts: string[] = [];
    let allString = true;
    req.on("data", (c) => {
      if (typeof c !== "string") allString = false;
      parts.push(c as unknown as string);
    });
    req.on("end", () => {
      console.log("allString", allString);
      console.log("body", parts.join(""));
      res.end("ok");
    });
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
      console.log(out.split("\r\n\r\n")[1]);
      resolve();
    });
    c.on("error", reject);
    c.on("connect", () => {
      c.write("POST / HTTP/1.1\r\nHost: x\r\nContent-Length: 5\r\nConnection: close\r\n\r\n");
      c.write(Buffer.from([0x61, 0xe4, 0xbd])); // The first two bytes of 'a' + '你'
      setTimeout(() => c.write(Buffer.from([0xa0, 0x62])), 50); // The last byte of '你' + 'b'
    });
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

main();

export {};
// A TLS server that speaks both h2 and HTTP/1.1 (it prefers h2): fetch's default Agent (undici, allowH2 on, ALPN ["http/1.1", "h2"])
// gets its answer. tsn has no node:http2, so its TLS client leaves "h2" out when other protocols are offered and the server picks
import * as tls from "node:tls";
import * as http2 from "node:http2";
const CA = "-----BEGIN CERTIFICATE-----\nMIIDHzCCAgegAwIBAgIUdahrcSQHicKYrW4feJhExL7rozQwDQYJKoZIhvcNAQEL\nBQAwFjEUMBIGA1UEAwwLdHNuIHRlc3QgQ0EwIBcNMjYxMjAzMjAyNDQ1WhgPMjEy\nNjExMDkyMDI0NDVaMBYxFDASBgNVBAMMC3RzbiB0ZXN0IENBMIIBIjANBgkqhkiG\n9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4eJOYVcvPz5BxPFf0xdGnfR2tWUQDX/agkAp\nztAudDbfpDrqLBrAlZEd36SbcIPfuLlne7+lecUtdYRS+ds2Wzc+umz2ASb7ZkV8\ndGJgX6lYdD0eL3vqANrW1bbyTbcy5q51XBuAn5CikcaXJJ1DmnHKmShGiItbEGvq\niZtIRYNW30YT1IN+bsK5XifNZe0ByBAdjuNcxDEVj+5J1TGv/mTQ9Uv6ym+uaVkf\nR+s/PNf4tMV4/BeWHXiULAM+EKBs7YYLN/cGAYGbkeiQVPYP4ktBzwy1yXnt4Ix7\nXuVypvxOOaLkZycBN/VhZSL2VOTSpITPjMuC308RaHgqu9lXMwIDAQABo2MwYTAd\nBgNVHQ4EFgQUa00mFWb4HDLEcNIIrmR8sEUetuMwHwYDVR0jBBgwFoAUa00mFWb4\nHDLEcNIIrmR8sEUetuMwDwYDVR0TAQH/BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYw\nDQYJKoZIhvcNAQELBQADggEBAIM1rr76bbm6rD7cIDARY1vQvtukYGDsZ1B6PKGB\n+E4zCDLqHuicNW9GS0/wnKOwRTJhOGSMD+lsAuItKQzP1ZYSny6X8UTI8uHChi09\nbKqrNVILrKUg8e3CAzKCG0uJqHxzNE3LBL+s+NAVAkNFlKoAFTGXh+Ba8apC8xOj\nTva/CrWsI9dMVI3EQk4MISV7Y1EWuCaRoLH0Y9q5bHUxmyrfA9rayDAho3rlVGvh\nEB1MAbTZdLVtgcajFazn/fuEThyJvG/dgAAYudWiy87MYn5nk5HemaNUbDWEpVsi\nLjjsLvjP5bLRRXpFtEqJl55AHW9QWNxFpPePLwxKVkEVf+Q=\n-----END CERTIFICATE-----\n";
const LEAF = "-----BEGIN CERTIFICATE-----\nMIIDRzCCAi+gAwIBAgIUMgVKY1gp595iPDfy5GVgWk9XQ1IwDQYJKoZIhvcNAQEL\nBQAwFjEUMBIGA1UEAwwLdHNuIHRlc3QgQ0EwIBcNMjYxMjAzMjAyNDQ1WhgPMjEy\nNjExMDkyMDI0NDVaMBQxEjAQBgNVBAMMCWxvY2FsaG9zdDCCASIwDQYJKoZIhvcN\nAQEBBQADggEPADCCAQoCggEBALFMiWC0bKvUV2UATE2NXYl8xbswuu1Cc3ukZbCp\n6sYG0YhY+mJyUR6TnciAtK+NQGfjjdkHvIELrtqTjgD9fXIexqb3QDNCkPAM5f7U\nccHbDFV9By8l4l780Hxb7EKxH/7B0Khf+lC2E39AFLJy2Hi9XxmEX5jA3K+7nL4C\n9byhIZ77z5mkCO6lCdliQWO0ag8W5czM7wmMbl8u3FNL8Uvkaw/DG3cv/vfintWR\nNphRuIh6HoJDh5dEXpm4knsI3zJ3j0rWOcY0V7ubk0VZTc6A07WZCmbqRsE1CSb7\nIqdLd0WVzQdZJ2B3C4tsSLY8c+4mSJI/YxYxaRVlYBh/Od0CAwEAAaOBjDCBiTAa\nBgNVHREEEzARgglsb2NhbGhvc3SHBH8AAAEwCQYDVR0TBAIwADALBgNVHQ8EBAMC\nBaAwEwYDVR0lBAwwCgYIKwYBBQUHAwEwHQYDVR0OBBYEFEVrmsQhAMK2qSsJKg2C\n/kS7MwBOMB8GA1UdIwQYMBaAFGtNJhVm+BwyxHDSCK5kfLBFHrbjMA0GCSqGSIb3\nDQEBCwUAA4IBAQBnjbWTyB0B7aklc7tQC34XXZEJeKHKJ398wzUgprCvc8qIsMad\nOKSVq2NzxtAsowPk3v6Uoc3W3X2KrF/VJY4ZTqIUQ8/3fIar+QHcfxH77nDEiVZp\n7dDrTfifCEGgHmZQ8uhuejYVpxaUDwAPTaPuUI4uMwlNQWr031wKhTCPRdjEW+ZG\nvd70TlIn1vfckFUr9Xh2Ezuy6+IJcoXFKtvlh6K+5A/wKhTk3kr/LGyFuuPVni4r\n4K/KVQdPI87A4qzVOtRE7IBVrmhgpWAZm9tWV+MLL11LTvdkJdwVsx6/hPTseQWY\nNhp5+iGvrRLG5Sr/t07q7V+jRqw6nqGk7eVa\n-----END CERTIFICATE-----\n";
const KEY = "-----BEGIN " + "PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCxTIlgtGyr1Fdl\nAExNjV2JfMW7MLrtQnN7pGWwqerGBtGIWPpiclEek53IgLSvjUBn443ZB7yBC67a\nk44A/X1yHsam90AzQpDwDOX+1HHB2wxVfQcvJeJe/NB8W+xCsR/+wdCoX/pQthN/\nQBSycth4vV8ZhF+YwNyvu5y+AvW8oSGe+8+ZpAjupQnZYkFjtGoPFuXMzO8JjG5f\nLtxTS/FL5GsPwxt3L/734p7VkTaYUbiIeh6CQ4eXRF6ZuJJ7CN8yd49K1jnGNFe7\nm5NFWU3OgNO1mQpm6kbBNQkm+yKnS3dFlc0HWSdgdwuLbEi2PHPuJkiSP2MWMWkV\nZWAYfzndAgMBAAECggEADchD05si6XaPtp+/zrWDBGmJG2SN21yzinR8nS+QOwWT\nqzQzfoyhZq2V8dyjbxQdYhYL1EeoLSXh2UboHoaWBlWDHr6QpItzpd1y0YzlLOsg\nudKGyPD6eGTRtiEVLBgFwzGAzV3soPKOcHFkSnzn+/bImjyyi7bOUPDWHeUwAhIp\nQcjAuAW/BaUYgILll246Po41JG3KERLQlV7e6Xl3dBgLTdMLb/+MaKyb62lvqh6e\nfJJaP31SW8VzZ3+ngUOHd5S6yxNjamBus7wibxcMgucxHU7xTg26cfJ3LK7YYuHH\np2OK9/L35DcE4qEGqDYj0QibqCIO7daWOkTnHHgXwQKBgQDoczi+62/QZLMj8MQX\n1d90XEX1Rn+YydlgFprk0S3CZeFBHMIRu6oweqBoP2e6Mrv1ZlUyTUBar9Qvftrg\nw4z3MADRnzkSclo/TrlQW1DbDhS/cgbC72UrLIfhxfi5RAwnSVPNNUHtPDCZ64aJ\nmkHU8wezoGtR6K4wPvSScvtBvQKBgQDDQu1GdaYpPjypwPNH9tBT9CtHk4vmEm4N\n5bZ/65/bjizNJMJpu8ZOt39wP2mGq5HDEtNzcEEEGJ4hCZOzVDARKLgyvPdacaID\nHF2xU++x5L4v7T0S+wxhq8vGdr3d6BnGEKZH57OWvmWxyWib5aS97SdXRoOwTOsP\nluSCtGeKoQKBgHL16S6jCd2qr94qiRCwuZ62s/KmNxy9V0BqbZiUy2jFMi4dpu1W\nPslTHFnyYb54sPSg86m5AwbWxr3moyFeFS17FCyX7oXtAC0nJgdT4h00TZaRMj7e\nXs6Ha3yBiI031jrnzQZEPKKzjeXR0evj2oMS3tA7mlgcF2nM+PAk5ZaRAoGBALBo\nYcfbeKAgS1wuJ10n3jVLDmLfKXBVzDogBA50CPup6k34XPB7pgDuBWOa1rLFhK4R\n7xmHHCYgO5Sre1Zzw+1stWWZlXuP2Agpc3hG1fIJL85K7neceiYvuK14D7dQ/yAT\nYLbr3TNelq/Vv/3ArmKsxHM0ELuR8ngmIhL3++ehAoGBAKNhG6+Yigw8qo0jrDKG\nEKXYSWtLQplYQFnQZNi96bPVQ31rzgyRp1VP2Pvg8EEQU0ctg03FLw5wRao/q2N8\nixQe6GKSP2NnrRJDPbsHEDSkYi7NAwU0v7abFtKV8xpJyOvVfG4hG2eYo4EOovig\n09qJxJhVuNRiSfy1vVc9RzU3\n-----END PRIVATE KEY-----\n";
const seen: string[] = [];
function frame(type: number, flags: number, stream: number, payload: Uint8Array): Buffer {
  const h = Buffer.alloc(9);
  h[0] = payload.length >> 16; h[1] = (payload.length >> 8) & 255; h[2] = payload.length & 255; h[3] = type; h[4] = flags; h.writeUInt32BE(stream, 5);
  return Buffer.concat([h, Buffer.from(payload)]);
}
// h2: the client preface, then frames; answers every HEADERS with ":status 200" (static table index 8) and a DATA "hi"
function serveH2(s: tls.TLSSocket) {
  let buf = Buffer.alloc(0), preface = false;
  s.write(frame(4, 0, 0, new Uint8Array(0)));
  s.on("data", (d: Buffer) => {
    buf = Buffer.concat([buf, d]);
    if (!preface) { if (buf.length < 24) return; buf = buf.subarray(24); preface = true; }
    while (buf.length >= 9) {
      const len = (buf[0] << 16) | (buf[1] << 8) | buf[2], type = buf[3], flags = buf[4], stream = buf.readUInt32BE(5) & 0x7fffffff;
      if (buf.length < 9 + len) return;
      buf = buf.subarray(9 + len);
      if (type === 4 && (flags & 1) === 0) s.write(frame(4, 1, 0, new Uint8Array(0)));
      if (type === 1) {
        s.write(frame(1, 4, stream, new Uint8Array([0x88])));
        s.write(frame(0, 1, stream, Buffer.from("hi")));
        const goaway = Buffer.alloc(8); goaway.writeUInt32BE(stream, 0);
        s.write(frame(7, 0, 0, goaway));
        s.end();
      }
    }
  });
}
const server = tls.createServer({ key: KEY, cert: LEAF, ALPNProtocols: ["h2", "http/1.1"] }, (s) => {
  s.on("error", () => {});
  seen.push(String(s.alpnProtocol));
  if (s.alpnProtocol === "h2") return serveH2(s);
  s.once("data", () => s.end("HTTP/1.1 200 OK\r\ncontent-length: 2\r\nconnection: close\r\n\r\nhi"));
});
server.on("tlsClientError", () => {});
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
const port = (server.address() as any).port;
tls.setDefaultCACertificates([...tls.getCACertificates("default"), CA]);

try {
  const r = await fetch(`https://localhost:${port}/x`);
  console.log("fetch:", r.status, await r.text());
} catch (e: any) {
  console.log("fetch failed:", e.message, e.cause?.message);
}
console.log("server picked a protocol:", seen.length === 1 && (seen[0] === "h2" || seen[0] === "http/1.1"));

function alpn(protos: string[] | undefined): Promise<string> {
  return new Promise((ok) => {
    const c = tls.connect({ host: "127.0.0.1", port, servername: "localhost", ALPNProtocols: protos }, () => {
      const p = String(c.alpnProtocol);
      c.end(); c.destroy();
      ok(p);
    });
    c.on("error", (e) => ok("error " + e.message));
  });
}
// what undici's Client does (lib/core/connect.js, lib/dispatcher/client.js): offer ["http/1.1", "h2"], then speak what was picked
function undiciLike(): Promise<string> {
  return new Promise((ok) => {
    const sock = tls.connect({ host: "127.0.0.1", port, servername: "localhost", ALPNProtocols: ["http/1.1", "h2"] }, () => {
      if (sock.alpnProtocol === "h2") {
        try {
          const session = http2.connect(`https://localhost:${port}`, { createConnection: () => sock });
          session.on("error", (e) => ok("h2 session error " + e.message));
          const req = session.request({ ":path": "/y" });
          let status = 0, body = "";
          req.on("response", (h) => { status = Number(h[":status"]); });
          req.setEncoding("utf8");
          req.on("data", (d: string) => { body += d; });
          req.on("end", () => { session.close(); ok(`${status} ${body}`); });
          req.end();
        } catch (e: any) {
          sock.destroy();
          ok("h2 failed: " + e.message);
        }
        return;
      }
      let text = "";
      sock.setEncoding("utf8");
      sock.on("data", (d: string) => { text += d; });
      sock.on("end", () => ok(`${text.split(" ")[1]} ${text.slice(text.indexOf("\r\n\r\n") + 4)}`));
      sock.write("GET /y HTTP/1.1\r\nhost: localhost\r\n\r\n");
    });
    sock.on("error", (e) => ok("error " + e.message));
  });
}
console.log("undici-like client:", await undiciLike());
console.log("only h2:", await alpn(["h2"]));
console.log("only http/1.1:", await alpn(["http/1.1"]));
console.log("none:", await alpn(undefined));
const both = await alpn(["h2", "http/1.1"]);
console.log("h2 and http/1.1:", both === "h2" || both === "http/1.1");
server.close();

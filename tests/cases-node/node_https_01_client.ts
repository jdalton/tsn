// node:https client (https.request / https.get / https.Agent, lib/classes/https.ts) against a TLS server answering HTTP by
// hand (certificates from tests/net-certs, inlined): a private CA, GET / POST, a keep-alive Agent reusing its socket,
// certificate errors (unknown issuer, self-signed, wrong host, custom checkServerIdentity), rejectUnauthorized: false,
// Agent defaults and getName, the protocol check.
import * as https from "node:https";
import * as tls from "node:tls";
import type { IncomingMessage } from "node:http";

const CA = "-----BEGIN CERTIFICATE-----\nMIIDHzCCAgegAwIBAgIUdahrcSQHicKYrW4feJhExL7rozQwDQYJKoZIhvcNAQEL\nBQAwFjEUMBIGA1UEAwwLdHNuIHRlc3QgQ0EwIBcNMjYxMjAzMjAyNDQ1WhgPMjEy\nNjExMDkyMDI0NDVaMBYxFDASBgNVBAMMC3RzbiB0ZXN0IENBMIIBIjANBgkqhkiG\n9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4eJOYVcvPz5BxPFf0xdGnfR2tWUQDX/agkAp\nztAudDbfpDrqLBrAlZEd36SbcIPfuLlne7+lecUtdYRS+ds2Wzc+umz2ASb7ZkV8\ndGJgX6lYdD0eL3vqANrW1bbyTbcy5q51XBuAn5CikcaXJJ1DmnHKmShGiItbEGvq\niZtIRYNW30YT1IN+bsK5XifNZe0ByBAdjuNcxDEVj+5J1TGv/mTQ9Uv6ym+uaVkf\nR+s/PNf4tMV4/BeWHXiULAM+EKBs7YYLN/cGAYGbkeiQVPYP4ktBzwy1yXnt4Ix7\nXuVypvxOOaLkZycBN/VhZSL2VOTSpITPjMuC308RaHgqu9lXMwIDAQABo2MwYTAd\nBgNVHQ4EFgQUa00mFWb4HDLEcNIIrmR8sEUetuMwHwYDVR0jBBgwFoAUa00mFWb4\nHDLEcNIIrmR8sEUetuMwDwYDVR0TAQH/BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYw\nDQYJKoZIhvcNAQELBQADggEBAIM1rr76bbm6rD7cIDARY1vQvtukYGDsZ1B6PKGB\n+E4zCDLqHuicNW9GS0/wnKOwRTJhOGSMD+lsAuItKQzP1ZYSny6X8UTI8uHChi09\nbKqrNVILrKUg8e3CAzKCG0uJqHxzNE3LBL+s+NAVAkNFlKoAFTGXh+Ba8apC8xOj\nTva/CrWsI9dMVI3EQk4MISV7Y1EWuCaRoLH0Y9q5bHUxmyrfA9rayDAho3rlVGvh\nEB1MAbTZdLVtgcajFazn/fuEThyJvG/dgAAYudWiy87MYn5nk5HemaNUbDWEpVsi\nLjjsLvjP5bLRRXpFtEqJl55AHW9QWNxFpPePLwxKVkEVf+Q=\n-----END CERTIFICATE-----\n";
const LEAF = "-----BEGIN CERTIFICATE-----\nMIIDRzCCAi+gAwIBAgIUMgVKY1gp595iPDfy5GVgWk9XQ1IwDQYJKoZIhvcNAQEL\nBQAwFjEUMBIGA1UEAwwLdHNuIHRlc3QgQ0EwIBcNMjYxMjAzMjAyNDQ1WhgPMjEy\nNjExMDkyMDI0NDVaMBQxEjAQBgNVBAMMCWxvY2FsaG9zdDCCASIwDQYJKoZIhvcN\nAQEBBQADggEPADCCAQoCggEBALFMiWC0bKvUV2UATE2NXYl8xbswuu1Cc3ukZbCp\n6sYG0YhY+mJyUR6TnciAtK+NQGfjjdkHvIELrtqTjgD9fXIexqb3QDNCkPAM5f7U\nccHbDFV9By8l4l780Hxb7EKxH/7B0Khf+lC2E39AFLJy2Hi9XxmEX5jA3K+7nL4C\n9byhIZ77z5mkCO6lCdliQWO0ag8W5czM7wmMbl8u3FNL8Uvkaw/DG3cv/vfintWR\nNphRuIh6HoJDh5dEXpm4knsI3zJ3j0rWOcY0V7ubk0VZTc6A07WZCmbqRsE1CSb7\nIqdLd0WVzQdZJ2B3C4tsSLY8c+4mSJI/YxYxaRVlYBh/Od0CAwEAAaOBjDCBiTAa\nBgNVHREEEzARgglsb2NhbGhvc3SHBH8AAAEwCQYDVR0TBAIwADALBgNVHQ8EBAMC\nBaAwEwYDVR0lBAwwCgYIKwYBBQUHAwEwHQYDVR0OBBYEFEVrmsQhAMK2qSsJKg2C\n/kS7MwBOMB8GA1UdIwQYMBaAFGtNJhVm+BwyxHDSCK5kfLBFHrbjMA0GCSqGSIb3\nDQEBCwUAA4IBAQBnjbWTyB0B7aklc7tQC34XXZEJeKHKJ398wzUgprCvc8qIsMad\nOKSVq2NzxtAsowPk3v6Uoc3W3X2KrF/VJY4ZTqIUQ8/3fIar+QHcfxH77nDEiVZp\n7dDrTfifCEGgHmZQ8uhuejYVpxaUDwAPTaPuUI4uMwlNQWr031wKhTCPRdjEW+ZG\nvd70TlIn1vfckFUr9Xh2Ezuy6+IJcoXFKtvlh6K+5A/wKhTk3kr/LGyFuuPVni4r\n4K/KVQdPI87A4qzVOtRE7IBVrmhgpWAZm9tWV+MLL11LTvdkJdwVsx6/hPTseQWY\nNhp5+iGvrRLG5Sr/t07q7V+jRqw6nqGk7eVa\n-----END CERTIFICATE-----\n";
const LEAF_KEY = "-----BEGIN " + "PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCxTIlgtGyr1Fdl\nAExNjV2JfMW7MLrtQnN7pGWwqerGBtGIWPpiclEek53IgLSvjUBn443ZB7yBC67a\nk44A/X1yHsam90AzQpDwDOX+1HHB2wxVfQcvJeJe/NB8W+xCsR/+wdCoX/pQthN/\nQBSycth4vV8ZhF+YwNyvu5y+AvW8oSGe+8+ZpAjupQnZYkFjtGoPFuXMzO8JjG5f\nLtxTS/FL5GsPwxt3L/734p7VkTaYUbiIeh6CQ4eXRF6ZuJJ7CN8yd49K1jnGNFe7\nm5NFWU3OgNO1mQpm6kbBNQkm+yKnS3dFlc0HWSdgdwuLbEi2PHPuJkiSP2MWMWkV\nZWAYfzndAgMBAAECggEADchD05si6XaPtp+/zrWDBGmJG2SN21yzinR8nS+QOwWT\nqzQzfoyhZq2V8dyjbxQdYhYL1EeoLSXh2UboHoaWBlWDHr6QpItzpd1y0YzlLOsg\nudKGyPD6eGTRtiEVLBgFwzGAzV3soPKOcHFkSnzn+/bImjyyi7bOUPDWHeUwAhIp\nQcjAuAW/BaUYgILll246Po41JG3KERLQlV7e6Xl3dBgLTdMLb/+MaKyb62lvqh6e\nfJJaP31SW8VzZ3+ngUOHd5S6yxNjamBus7wibxcMgucxHU7xTg26cfJ3LK7YYuHH\np2OK9/L35DcE4qEGqDYj0QibqCIO7daWOkTnHHgXwQKBgQDoczi+62/QZLMj8MQX\n1d90XEX1Rn+YydlgFprk0S3CZeFBHMIRu6oweqBoP2e6Mrv1ZlUyTUBar9Qvftrg\nw4z3MADRnzkSclo/TrlQW1DbDhS/cgbC72UrLIfhxfi5RAwnSVPNNUHtPDCZ64aJ\nmkHU8wezoGtR6K4wPvSScvtBvQKBgQDDQu1GdaYpPjypwPNH9tBT9CtHk4vmEm4N\n5bZ/65/bjizNJMJpu8ZOt39wP2mGq5HDEtNzcEEEGJ4hCZOzVDARKLgyvPdacaID\nHF2xU++x5L4v7T0S+wxhq8vGdr3d6BnGEKZH57OWvmWxyWib5aS97SdXRoOwTOsP\nluSCtGeKoQKBgHL16S6jCd2qr94qiRCwuZ62s/KmNxy9V0BqbZiUy2jFMi4dpu1W\nPslTHFnyYb54sPSg86m5AwbWxr3moyFeFS17FCyX7oXtAC0nJgdT4h00TZaRMj7e\nXs6Ha3yBiI031jrnzQZEPKKzjeXR0evj2oMS3tA7mlgcF2nM+PAk5ZaRAoGBALBo\nYcfbeKAgS1wuJ10n3jVLDmLfKXBVzDogBA50CPup6k34XPB7pgDuBWOa1rLFhK4R\n7xmHHCYgO5Sre1Zzw+1stWWZlXuP2Agpc3hG1fIJL85K7neceiYvuK14D7dQ/yAT\nYLbr3TNelq/Vv/3ArmKsxHM0ELuR8ngmIhL3++ehAoGBAKNhG6+Yigw8qo0jrDKG\nEKXYSWtLQplYQFnQZNi96bPVQ31rzgyRp1VP2Pvg8EEQU0ctg03FLw5wRao/q2N8\nixQe6GKSP2NnrRJDPbsHEDSkYi7NAwU0v7abFtKV8xpJyOvVfG4hG2eYo4EOovig\n09qJxJhVuNRiSfy1vVc9RzU3\n-----END PRIVATE KEY-----\n";
const SELF = "-----BEGIN CERTIFICATE-----\nMIIDJzCCAg+gAwIBAgIUMay7epkFY9/anV7KR1w1xbSqeckwDQYJKoZIhvcNAQEL\nBQAwFDESMBAGA1UEAwwJbG9jYWxob3N0MCAXDTI2MTIwMzIwMjQ0NVoYDzIxMjYx\nMTA5MjAyNDQ1WjAUMRIwEAYDVQQDDAlsb2NhbGhvc3QwggEiMA0GCSqGSIb3DQEB\nAQUAA4IBDwAwggEKAoIBAQCmCEeTMhK1ImvIig2rvNSo6pziLk9sFs2nYVYwW/qr\noRies3sTU+Lg/7nkq2lmpRJTjAtwiMEHJzO/rM1vBGMHWdQdSCW04gvgoMUTnHi2\nmrlMIDVVBSB3gK7mKEpWlq8Ya0CEht4F+aW5IHv+UW1T25iBSlQRLfqmnbUnMZUS\nmt2VLKRTKPFNXos8TkAJ0qJdjJ87/yIx15XXRdRuTQFCGuFdX+yYOwAyVaPJJSgS\nbmdWPSv37PMyWNvgHdoMVhMhm6mfgkHCwfNNCKWab+dCCWO1kFvsLPgcCZY360V6\nHQ5GgjEfC3MjfhOayXTUxAtC4qO7Kxxjmz8/GctdMIjrAgMBAAGjbzBtMB0GA1Ud\nDgQWBBRGPpUIEY0LKG0h7oQ09IRMO3lPLzAfBgNVHSMEGDAWgBRGPpUIEY0LKG0h\n7oQ09IRMO3lPLzAPBgNVHRMBAf8EBTADAQH/MBoGA1UdEQQTMBGCCWxvY2FsaG9z\ndIcEfwAAATANBgkqhkiG9w0BAQsFAAOCAQEAEA1SywgO0NfhzFrfIzabqYgM2E3B\nvK36dYVDTHgmqIWBW16dEJStX3MHRM7QFRnERhvsYl4Jh2ROhrOqvgMYCLNvuCc3\nsOvryoYpxwUIEZ+GeiXrTk52fIK0N1BhTiKOStKPzwb9QxGiE2lKgrvOH7arF0Mx\nAKdnT0JIXNVDDJko0v9iAhxxiGMlsh/XS2M8UL86SOkbflz12CkJ0oPnZCUUZetA\nE2t876F31f9Q/pi1JErn64+P0sN4ifaGyjFJctLOm5e4aZeVJL7iHzKOI7Ua8skB\nr22xlZS8v8uWTeEQmOrV1RACFNAyZUaF74Xe63xFrJ5bqb4LmB3ckTNfLQ==\n-----END CERTIFICATE-----\n";
const SELF_KEY = "-----BEGIN " + "PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCmCEeTMhK1ImvI\nig2rvNSo6pziLk9sFs2nYVYwW/qroRies3sTU+Lg/7nkq2lmpRJTjAtwiMEHJzO/\nrM1vBGMHWdQdSCW04gvgoMUTnHi2mrlMIDVVBSB3gK7mKEpWlq8Ya0CEht4F+aW5\nIHv+UW1T25iBSlQRLfqmnbUnMZUSmt2VLKRTKPFNXos8TkAJ0qJdjJ87/yIx15XX\nRdRuTQFCGuFdX+yYOwAyVaPJJSgSbmdWPSv37PMyWNvgHdoMVhMhm6mfgkHCwfNN\nCKWab+dCCWO1kFvsLPgcCZY360V6HQ5GgjEfC3MjfhOayXTUxAtC4qO7Kxxjmz8/\nGctdMIjrAgMBAAECggEAFHSIWOv+M7RkwhAGxNCer0bkWCtWG/N9QnCysoI1J7L7\nulr+FUYBpDBtVxeqhHu0KSM4/5QhmpTWV82IK8lxvTnwcOvEFX0Und1AxSdDFKrg\nRwQ1fd7ZU/prJy5HO6lp3gt3Uec0cFkESq1kCVOVMWkoaKQJ0moElkVvcuo1Zaqy\n4SWj8EEWDfyhlyd2HX27w2DUTTeoOV2Yyeuz6RBRiCFt51QtuNyE3W7CpNLGGKVG\nPuiIhNT0b1IvHchayq6qhsN+7Q+AehgFlaPDqPjX8bCQ9JbjORQCHurpTJFMP5Mm\nSLELW6Oq7AdfFxww+JzmfE7uSFa3RfqlfSlsSeOHTQKBgQDDsk1CpJyjqB66uYvE\n/lhRMcJQGP44gxIgkZoSfm1zePuyX30MO+JP2UUsIrdtvDHplaQMi+LMxPVHAOzQ\noYe6c2tlqfVTAKRz5C3NB70Aj0JKD1NiPSJchH1ZgGtPvcVpiOkTZGWdEfWAPrb5\nomFFTSOrEcysIg27l9Pif7ORxwKBgQDZMeTeidDY6CHx53DNdgEfiBwvL6UgKd7Y\nLxX+e1n9MnH+UJQMWgOA2+qiZHuN5I7uL9HF8PUi6j+8ClrgOCQe2yhX7/+72z9i\nxMPUFZzv0seGDCV8sbwB540+sZ2ECrUFt/hu/GO2FjIP1pYG79l2N8bIs/K9cufj\nW+OyR1LPvQKBgA8/7rtZvocWS8a7PMQOGe3B1eWN/QmEVT5KeloklfzgmaSNwl3Y\nsMsOIFDPJ8IaXz1XluAPao4QbxioXsvnOn9yDRVwCBj+vNH3HwaSKs1HXKAOz62h\nG/Nfs7Dsy+/71s1hiOAk+7IguyPSP0n2uGPBHh1vlqZ3ROCwdSd6UhDzAoGBAK7I\nAvi+iO10aJSlfdYphx/bxWqHeedXKnhn89gVZcZmyOsx5uHFshoJX1kNaYw3CHpO\nyw3yKSLOxTlKT/Ut2ItoK6AQh4iiF/EgjMJoHiG0SlHqBmTBFp2lu7le73Yps6EF\negu+WXNXizPJqHOuoh4LJpGulcG07Ty+Xo7B7Lc1AoGAP1sC+cDziyRXJAC6jmXn\nT3bnBXc5ECeRORLBmt9HTejxLF0TfP2JaBYkCG7lKmsyo0/jeQtbbRM7uqTGsEm5\n30op2ey5smvnmAxuc4LlklMEN/EPtznvzmVSbS+ItmlpxCI6/oVmL66+e8B9fzcr\nq+w0jP7Z3AqE200VgVQ6O9k=\n-----END PRIVATE KEY-----\n";

// the server side's lines are collected and printed at the end
const serverLog: string[] = [];

function serve(key: string, cert: string): Promise<tls.Server> {
  const server = tls.createServer({ key: key, cert: cert }, (sock) => {
    sock.on("error", () => {});
    let buf = "";
    sock.on("data", (d: Buffer) => {
      buf += d.toString();
      for (;;) {
        const end = buf.indexOf("\r\n\r\n");
        if (end < 0) return;
        const head = buf.slice(0, end);
        const m = /\r\ncontent-length: (\d+)/i.exec(head);
        const len = m ? Number(m[1]) : 0;
        if (buf.length < end + 4 + len) return;
        const body = buf.slice(end + 4, end + 4 + len);
        buf = buf.slice(end + 4 + len);
        const lines = head.split("\r\n");
        const host = lines.find((l) => l.toLowerCase().startsWith("host:")) ?? "";
        const conn = lines.find((l) => l.toLowerCase().startsWith("connection:")) ?? "";
        serverLog.push(`${lines[0]} | ${host.replace(/:\d+$/, ":PORT")} | ${conn} | body=${JSON.stringify(body)}`);
        const text = `you sent ${lines[0].split(" ")[0]} ${lines[0].split(" ")[1]} (${body.length} bytes)`;
        sock.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: ${text.length}\r\nX-Secure: yes\r\n\r\n${text}`);
      }
    });
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function portOf(s: tls.Server): number {
  const a = s.address();
  if (a === null || typeof a === "string") throw new Error("no address");
  return a.port;
}

function collect(label: string, res: IncomingMessage): Promise<void> {
  return new Promise((resolve) => {
    let body = "";
    // the socket goes back to the agent (res.socket = null) by the time 'end' is emitted
    const sock = res.socket as tls.TLSSocket;
    res.setEncoding("utf8");
    res.on("data", (c: string) => { body += c; });
    res.on("end", () => {
      console.log(label, res.statusCode, res.headers["content-type"], res.headers["x-secure"], JSON.stringify(body),
        "authorized=" + sock.authorized, sock.getProtocol() !== null);
      resolve();
    });
  });
}

function attempt(label: string, start: (cb: (res: IncomingMessage) => void) => import("node:http").ClientRequest): Promise<void> {
  return new Promise((resolve) => {
    const req = start((res) => { collect(label, res).then(resolve); });
    req.on("error", (e: Error & { code?: string }) => {
      console.log(label, "error", e.code, e.message.replace(/:\d+$/, ":PORT"));
      resolve();
    });
  });
}

async function main(): Promise<void> {
  const good = await serve(LEAF_KEY, LEAF);
  const self = await serve(SELF_KEY, SELF);
  const p = portOf(good);
  const ps = portOf(self);

  await attempt("get localhost", (cb) => https.get(`https://localhost:${p}/a?x=1`, { ca: CA }, cb));

  await attempt("post 127.0.0.1", (cb) => {
    const req = https.request({ host: "127.0.0.1", port: p, path: "/post", method: "POST", ca: CA,
      headers: { "Content-Type": "application/json" } }, cb);
    req.end(JSON.stringify({ a: 1 }));
    return req;
  });

  const agent = new https.Agent({ keepAlive: true, maxSockets: 1, ca: CA });
  for (const path of ["/one", "/two"]) {
    await new Promise<void>((resolve) => {
      const req = https.get({ host: "localhost", port: p, path, agent }, (res) => {
        collect("agent " + path + " reused=" + req.reusedSocket, res).then(resolve);
      });
    });
  }
  agent.destroy();

  await attempt("no ca", (cb) => https.get(`https://localhost:${p}/`, cb));
  await attempt("self-signed", (cb) => https.get(`https://localhost:${ps}/`, cb));
  await attempt("wrong host", (cb) => https.get({ host: "127.0.0.1", port: p, path: "/", servername: "example.com", ca: CA }, cb));
  await attempt("rejectUnauthorized false", (cb) => https.get({ host: "localhost", port: ps, path: "/insecure", rejectUnauthorized: false }, cb));
  await attempt("checkServerIdentity", (cb) => https.get({
    host: "localhost", port: p, path: "/", ca: CA,
    checkServerIdentity: (host: string, cert: tls.PeerCertificate) => new Error(`refusing ${host} (${cert.subject.CN})`),
  }, cb));

  console.log("globalAgent", https.globalAgent.maxSockets, https.globalAgent.maxFreeSockets, https.globalAgent.options.keepAlive, https.globalAgent.options.timeout);
  const a2 = new https.Agent();
  console.log("new Agent", a2.maxSockets, a2.maxTotalSockets, a2.options.maxCachedSessions);
  console.log("getName", a2.getName({ host: "h", port: 1, rejectUnauthorized: false, servername: "x", minVersion: "TLSv1.2" }));
  console.log("getName same servername", a2.getName({ host: "h", port: 1, servername: "h" }));

  try {
    https.get(`http://localhost:${p}/`);
  } catch (e) {
    const err = e as Error & { code?: string };
    console.log("protocol", err.name, err.code, err.message);
  }

  good.close();
  self.close();
  for (const l of serverLog) console.log("server:", l);
}

main();

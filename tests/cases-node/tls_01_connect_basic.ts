// node:tls client and server over loopback (certificates from tests/net-certs, inlined): handshake with a private CA,
// ALPN, protocol / cipher, the peer certificate's fields, data both ways, half-close and close.
import * as tls from "node:tls";

const CA = "-----BEGIN CERTIFICATE-----\nMIIDHzCCAgegAwIBAgIUdahrcSQHicKYrW4feJhExL7rozQwDQYJKoZIhvcNAQEL\nBQAwFjEUMBIGA1UEAwwLdHNuIHRlc3QgQ0EwIBcNMjYxMjAzMjAyNDQ1WhgPMjEy\nNjExMDkyMDI0NDVaMBYxFDASBgNVBAMMC3RzbiB0ZXN0IENBMIIBIjANBgkqhkiG\n9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4eJOYVcvPz5BxPFf0xdGnfR2tWUQDX/agkAp\nztAudDbfpDrqLBrAlZEd36SbcIPfuLlne7+lecUtdYRS+ds2Wzc+umz2ASb7ZkV8\ndGJgX6lYdD0eL3vqANrW1bbyTbcy5q51XBuAn5CikcaXJJ1DmnHKmShGiItbEGvq\niZtIRYNW30YT1IN+bsK5XifNZe0ByBAdjuNcxDEVj+5J1TGv/mTQ9Uv6ym+uaVkf\nR+s/PNf4tMV4/BeWHXiULAM+EKBs7YYLN/cGAYGbkeiQVPYP4ktBzwy1yXnt4Ix7\nXuVypvxOOaLkZycBN/VhZSL2VOTSpITPjMuC308RaHgqu9lXMwIDAQABo2MwYTAd\nBgNVHQ4EFgQUa00mFWb4HDLEcNIIrmR8sEUetuMwHwYDVR0jBBgwFoAUa00mFWb4\nHDLEcNIIrmR8sEUetuMwDwYDVR0TAQH/BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYw\nDQYJKoZIhvcNAQELBQADggEBAIM1rr76bbm6rD7cIDARY1vQvtukYGDsZ1B6PKGB\n+E4zCDLqHuicNW9GS0/wnKOwRTJhOGSMD+lsAuItKQzP1ZYSny6X8UTI8uHChi09\nbKqrNVILrKUg8e3CAzKCG0uJqHxzNE3LBL+s+NAVAkNFlKoAFTGXh+Ba8apC8xOj\nTva/CrWsI9dMVI3EQk4MISV7Y1EWuCaRoLH0Y9q5bHUxmyrfA9rayDAho3rlVGvh\nEB1MAbTZdLVtgcajFazn/fuEThyJvG/dgAAYudWiy87MYn5nk5HemaNUbDWEpVsi\nLjjsLvjP5bLRRXpFtEqJl55AHW9QWNxFpPePLwxKVkEVf+Q=\n-----END CERTIFICATE-----\n";
const LEAF = "-----BEGIN CERTIFICATE-----\nMIIDRzCCAi+gAwIBAgIUMgVKY1gp595iPDfy5GVgWk9XQ1IwDQYJKoZIhvcNAQEL\nBQAwFjEUMBIGA1UEAwwLdHNuIHRlc3QgQ0EwIBcNMjYxMjAzMjAyNDQ1WhgPMjEy\nNjExMDkyMDI0NDVaMBQxEjAQBgNVBAMMCWxvY2FsaG9zdDCCASIwDQYJKoZIhvcN\nAQEBBQADggEPADCCAQoCggEBALFMiWC0bKvUV2UATE2NXYl8xbswuu1Cc3ukZbCp\n6sYG0YhY+mJyUR6TnciAtK+NQGfjjdkHvIELrtqTjgD9fXIexqb3QDNCkPAM5f7U\nccHbDFV9By8l4l780Hxb7EKxH/7B0Khf+lC2E39AFLJy2Hi9XxmEX5jA3K+7nL4C\n9byhIZ77z5mkCO6lCdliQWO0ag8W5czM7wmMbl8u3FNL8Uvkaw/DG3cv/vfintWR\nNphRuIh6HoJDh5dEXpm4knsI3zJ3j0rWOcY0V7ubk0VZTc6A07WZCmbqRsE1CSb7\nIqdLd0WVzQdZJ2B3C4tsSLY8c+4mSJI/YxYxaRVlYBh/Od0CAwEAAaOBjDCBiTAa\nBgNVHREEEzARgglsb2NhbGhvc3SHBH8AAAEwCQYDVR0TBAIwADALBgNVHQ8EBAMC\nBaAwEwYDVR0lBAwwCgYIKwYBBQUHAwEwHQYDVR0OBBYEFEVrmsQhAMK2qSsJKg2C\n/kS7MwBOMB8GA1UdIwQYMBaAFGtNJhVm+BwyxHDSCK5kfLBFHrbjMA0GCSqGSIb3\nDQEBCwUAA4IBAQBnjbWTyB0B7aklc7tQC34XXZEJeKHKJ398wzUgprCvc8qIsMad\nOKSVq2NzxtAsowPk3v6Uoc3W3X2KrF/VJY4ZTqIUQ8/3fIar+QHcfxH77nDEiVZp\n7dDrTfifCEGgHmZQ8uhuejYVpxaUDwAPTaPuUI4uMwlNQWr031wKhTCPRdjEW+ZG\nvd70TlIn1vfckFUr9Xh2Ezuy6+IJcoXFKtvlh6K+5A/wKhTk3kr/LGyFuuPVni4r\n4K/KVQdPI87A4qzVOtRE7IBVrmhgpWAZm9tWV+MLL11LTvdkJdwVsx6/hPTseQWY\nNhp5+iGvrRLG5Sr/t07q7V+jRqw6nqGk7eVa\n-----END CERTIFICATE-----\n";
const LEAF_KEY = "-----BEGIN " + "PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCxTIlgtGyr1Fdl\nAExNjV2JfMW7MLrtQnN7pGWwqerGBtGIWPpiclEek53IgLSvjUBn443ZB7yBC67a\nk44A/X1yHsam90AzQpDwDOX+1HHB2wxVfQcvJeJe/NB8W+xCsR/+wdCoX/pQthN/\nQBSycth4vV8ZhF+YwNyvu5y+AvW8oSGe+8+ZpAjupQnZYkFjtGoPFuXMzO8JjG5f\nLtxTS/FL5GsPwxt3L/734p7VkTaYUbiIeh6CQ4eXRF6ZuJJ7CN8yd49K1jnGNFe7\nm5NFWU3OgNO1mQpm6kbBNQkm+yKnS3dFlc0HWSdgdwuLbEi2PHPuJkiSP2MWMWkV\nZWAYfzndAgMBAAECggEADchD05si6XaPtp+/zrWDBGmJG2SN21yzinR8nS+QOwWT\nqzQzfoyhZq2V8dyjbxQdYhYL1EeoLSXh2UboHoaWBlWDHr6QpItzpd1y0YzlLOsg\nudKGyPD6eGTRtiEVLBgFwzGAzV3soPKOcHFkSnzn+/bImjyyi7bOUPDWHeUwAhIp\nQcjAuAW/BaUYgILll246Po41JG3KERLQlV7e6Xl3dBgLTdMLb/+MaKyb62lvqh6e\nfJJaP31SW8VzZ3+ngUOHd5S6yxNjamBus7wibxcMgucxHU7xTg26cfJ3LK7YYuHH\np2OK9/L35DcE4qEGqDYj0QibqCIO7daWOkTnHHgXwQKBgQDoczi+62/QZLMj8MQX\n1d90XEX1Rn+YydlgFprk0S3CZeFBHMIRu6oweqBoP2e6Mrv1ZlUyTUBar9Qvftrg\nw4z3MADRnzkSclo/TrlQW1DbDhS/cgbC72UrLIfhxfi5RAwnSVPNNUHtPDCZ64aJ\nmkHU8wezoGtR6K4wPvSScvtBvQKBgQDDQu1GdaYpPjypwPNH9tBT9CtHk4vmEm4N\n5bZ/65/bjizNJMJpu8ZOt39wP2mGq5HDEtNzcEEEGJ4hCZOzVDARKLgyvPdacaID\nHF2xU++x5L4v7T0S+wxhq8vGdr3d6BnGEKZH57OWvmWxyWib5aS97SdXRoOwTOsP\nluSCtGeKoQKBgHL16S6jCd2qr94qiRCwuZ62s/KmNxy9V0BqbZiUy2jFMi4dpu1W\nPslTHFnyYb54sPSg86m5AwbWxr3moyFeFS17FCyX7oXtAC0nJgdT4h00TZaRMj7e\nXs6Ha3yBiI031jrnzQZEPKKzjeXR0evj2oMS3tA7mlgcF2nM+PAk5ZaRAoGBALBo\nYcfbeKAgS1wuJ10n3jVLDmLfKXBVzDogBA50CPup6k34XPB7pgDuBWOa1rLFhK4R\n7xmHHCYgO5Sre1Zzw+1stWWZlXuP2Agpc3hG1fIJL85K7neceiYvuK14D7dQ/yAT\nYLbr3TNelq/Vv/3ArmKsxHM0ELuR8ngmIhL3++ehAoGBAKNhG6+Yigw8qo0jrDKG\nEKXYSWtLQplYQFnQZNi96bPVQ31rzgyRp1VP2Pvg8EEQU0ctg03FLw5wRao/q2N8\nixQe6GKSP2NnrRJDPbsHEDSkYi7NAwU0v7abFtKV8xpJyOvVfG4hG2eYo4EOovig\n09qJxJhVuNRiSfy1vVc9RzU3\n-----END PRIVATE KEY-----\n";

// the server side's lines are collected and printed at the end (the two sides' order is up to the scheduler)
const serverLog: string[] = [];

async function main(): Promise<void> {
  const server = tls.createServer({ key: LEAF_KEY, cert: LEAF, ALPNProtocols: ["h2", "http/1.1"] }, (sock) => {
    serverLog.push(`server: secureConnection ${sock.encrypted} ${sock.alpnProtocol} ${sock.servername}`);
    let got = "";
    sock.on("data", (d: Buffer) => {
      got += d.toString();
    });
    sock.on("end", () => {
      serverLog.push("server: got " + JSON.stringify(got));
      sock.end("bye from server");
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address();
  if (addr === null || typeof addr === "string") throw new Error("no address");

  await new Promise<void>((resolve, reject) => {
    const c = tls.connect({ host: "127.0.0.1", port: addr.port, servername: "localhost", ca: CA, ALPNProtocols: ["http/1.1"] }, () => {
      console.log("client: secureConnect authorized", c.authorized);
      console.log("client: alpn", c.alpnProtocol, "protocol", c.getProtocol());
      const ci = c.getCipher();
      console.log("client: cipher", ci?.version);
      const cert = c.getPeerCertificate();
      console.log("client: subject CN", cert.subject.CN, "issuer CN", cert.issuer.CN);
      console.log("client: altnames", cert.subjectaltname);
      console.log("client: valid", cert.valid_from, "/", cert.valid_to);
      console.log("client: serial", cert.serialNumber, "ca", cert.ca, "bits", cert.bits, "exponent", cert.exponent);
      console.log("client: fp256", cert.fingerprint256);
      console.log("client: raw", cert.raw.length);
      c.write("hello ");
      c.end("from client");
    });
    let got = "";
    c.on("data", (d: Buffer) => {
      got += d.toString();
    });
    c.on("end", () => console.log("client: end", JSON.stringify(got)));
    c.on("close", () => {
      console.log("client: close");
      resolve();
    });
    c.on("error", reject);
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
  for (const l of serverLog) console.log(l);
  console.log("done");
}

main();

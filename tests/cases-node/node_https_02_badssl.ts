// node:https certificate errors in the style of badssl.com, against Node: an expired certificate (trusted through ca,
// and untrusted), a wrong host name for an IP, an unknown issuer through a keep-alive Agent, and the same request
// accepted with rejectUnauthorized: false (authorized on the socket).
import * as https from "node:https";
import * as tls from "node:tls";

const EXPIRED = "-----BEGIN CERTIFICATE-----\nMIIDJTCCAg2gAwIBAgIUAR9ouBPUH3EFCjJqxtqs5P9t+N4wDQYJKoZIhvcNAQEL\nBQAwFDESMBAGA1UEAwwJbG9jYWxob3N0MB4XDTIwMDEwMTAwMDAwMFoXDTIwMDIw\nMTAwMDAwMFowFDESMBAGA1UEAwwJbG9jYWxob3N0MIIBIjANBgkqhkiG9w0BAQEF\nAAOCAQ8AMIIBCgKCAQEA0DLVT180NMkghvzcqRDq8liLBz5p9gy44qR+En8LWkgs\nM2UIdlI8NXtW2jL12yC+KUSytB5fMySx1rCSpaPG3wf+84QinKBbbpWJlrJwyuhk\nTCIxw1BtgBFLFuA8qUBkW6aYobkoEz8Tq87URPJyjS6RBkVZKH+JKQlszrKrAono\nCoHA1lRjKi6eSXV+gEcUdYHsefoHcUTnzCXeSIDUK3k/rPyvquOkVfag+aeEoX42\nh+6NyHbcyzL8s52smzI0taVpA1p3bMz3vEXIlMQ2NrfTnLMYJbBtz21j+JQaERHE\ngkvr+ItJYIK6Yu3p/+XZlX32hQhnEBSi6yhOXsieQwIDAQABo28wbTAdBgNVHQ4E\nFgQUVKEPRPepaCj7siuPIlAaSsawwJ4wHwYDVR0jBBgwFoAUVKEPRPepaCj7siuP\nIlAaSsawwJ4wDwYDVR0TAQH/BAUwAwEB/zAaBgNVHREEEzARgglsb2NhbGhvc3SH\nBH8AAAEwDQYJKoZIhvcNAQELBQADggEBADk2FgPi+kDe3YSg8LLDbBvJ2SmwDa+c\nBDa4KO574rWZyq0zDARLQilqgF2HPtypHXmilbc3sidKVI93rp1MGnuicW39YYgV\nC/xiXyBi0PY7IF+DBfE8KRjqm0ciQJCEZeLDrEIKWz7moi86IKySEa4Vttk3DrzN\npJp3uLgFFV5Ne4yXHqO497QbSdCI/EHRb7LUzTMwDxij5MDLv6+mR+NiVM1wjlJI\nREU8fD5EbAFSlhzw0bBmdEuk0nHcNIU2y3HAYgFaElwWL8f/xWQ39WHCoOt/X2PF\nUgKYEOkEvIpxr+Jg3xSippLDtUzL0jjkPDzVYBqAh9Ytf2EEZwObbvw=\n-----END CERTIFICATE-----\n";
const EXPIRED_KEY = "-----BEGIN " + "PRIVATE KEY-----\nMIIEvAIBADANBgkqhkiG9w0BAQEFAASCBKYwggSiAgEAAoIBAQDQMtVPXzQ0ySCG\n/NypEOryWIsHPmn2DLjipH4SfwtaSCwzZQh2Ujw1e1baMvXbIL4pRLK0Hl8zJLHW\nsJKlo8bfB/7zhCKcoFtulYmWsnDK6GRMIjHDUG2AEUsW4DypQGRbppihuSgTPxOr\nztRE8nKNLpEGRVkof4kpCWzOsqsCiegKgcDWVGMqLp5JdX6ARxR1gex5+gdxROfM\nJd5IgNQreT+s/K+q46RV9qD5p4ShfjaH7o3IdtzLMvyznaybMjS1pWkDWndszPe8\nRciUxDY2t9OcsxglsG3PbWP4lBoREcSCS+v4i0lggrpi7en/5dmVffaFCGcQFKLr\nKE5eyJ5DAgMBAAECggEACzmqaZii+nObptuMVCs+16kxeccCNIt0Dng6+elSpd/9\nThoU7jg52dJYGPSlb9agmh4DmpWGoX3Jft9PUNH3P4AxXVTS/ungdCJo5DCjxzTn\nb3lqgHLeLIkCKO4XJzL7Fjvxv8p5YCxG9bz1kfAWgAkyNYnYqEfUD9vbu3tDoCPR\ncjwhAwkX/EBsedqf/CB43CFgwz4W1O/iJyolZqcAubTzMz5MJwKdmzb73S0qxBbL\nYYTZCGAOmNHf9ApQhgawke5iuscS0OjdknrzXO6qylVUFr/BrGTtqVdfeIXrYmIF\nZ9/vpma9K+2Cb1zjyayjKpEPaZ1+e2Mt7thSZU17tQKBgQDrMf2Q8cXrEV/IDErb\nGsRu+zNqmUkbnjVPf7LZm755mJisJS2vrPep+b4VlUyKQDwatm4pPbGG2gmWPmgA\nSOawD8YpGzE9hv889sL61IK9bx1cQbTtw1eng4TdiGaSzBPj9NOFGjyJ8Rac1TvY\nL6zaEBxHKRXJpX9qRovTm9/d1QKBgQDinYA4gJrbQVBS3jbbkBPWAu3U0tPoq8ca\nTj0lufOzYavgRtJXFwrVPgDAtALiPFdEHR9FQ5Ux8Y/uvcjZeA/ZXmdoGr63/0Gm\nY2BmzxHIsP2VKap9+thtKgkkGHxcLSmm4/M87pSetlZRb8AdJaVbluXe1kkKPnMT\nCj1DeTNftwKBgB0eeVhitrBd3E/2RaZO8BcVfs4p4EVNFyialNggUjrXy780cy2W\n6qrewswFSg6r2UUtZQIyIzKg+CLj4xh17inKKiyYs0X82sj/fDB18yHlCeuMLwxo\n7QdOXzrWUmzGW4gTncSS9P/XG4ebVudzL6Fn8ThWO95VYSsVROaUG+lpAoGAVbnv\nP3CnJDpZAIA/kF+4oUUKY3A96c7Rywm95/+oSTuxoW4pM/jriC+kaUGvtZXODV5W\n7gTa88HGCTKSQHJCzKABzkgPzdsqIp+FYF8FAz6xLzRL4sx6AxHb02PP567OCuxA\nn9RBNKkVjkkQC/apzzQOUXYOu2lUbud4tYWsAZECgYBg2lYqOxQsvZbDByVrRker\nm7lTc+rEbCGIkhbw7MzgzRkN4WlQBAefdm1h8IIjEHRmMVcaECjnWd5/0ZKZ36Hf\na9fBZrPB0QSrzDhhvpEevuEilVzKSWCe6h0CbvRpEzhjIjNQdE+OKz5jlkP3HKZn\n8hOrwD1eEj0BuG5bxokwOw==\n-----END PRIVATE KEY-----\n";
const LEAF = "-----BEGIN CERTIFICATE-----\nMIIDRzCCAi+gAwIBAgIUMgVKY1gp595iPDfy5GVgWk9XQ1IwDQYJKoZIhvcNAQEL\nBQAwFjEUMBIGA1UEAwwLdHNuIHRlc3QgQ0EwIBcNMjYxMjAzMjAyNDQ1WhgPMjEy\nNjExMDkyMDI0NDVaMBQxEjAQBgNVBAMMCWxvY2FsaG9zdDCCASIwDQYJKoZIhvcN\nAQEBBQADggEPADCCAQoCggEBALFMiWC0bKvUV2UATE2NXYl8xbswuu1Cc3ukZbCp\n6sYG0YhY+mJyUR6TnciAtK+NQGfjjdkHvIELrtqTjgD9fXIexqb3QDNCkPAM5f7U\nccHbDFV9By8l4l780Hxb7EKxH/7B0Khf+lC2E39AFLJy2Hi9XxmEX5jA3K+7nL4C\n9byhIZ77z5mkCO6lCdliQWO0ag8W5czM7wmMbl8u3FNL8Uvkaw/DG3cv/vfintWR\nNphRuIh6HoJDh5dEXpm4knsI3zJ3j0rWOcY0V7ubk0VZTc6A07WZCmbqRsE1CSb7\nIqdLd0WVzQdZJ2B3C4tsSLY8c+4mSJI/YxYxaRVlYBh/Od0CAwEAAaOBjDCBiTAa\nBgNVHREEEzARgglsb2NhbGhvc3SHBH8AAAEwCQYDVR0TBAIwADALBgNVHQ8EBAMC\nBaAwEwYDVR0lBAwwCgYIKwYBBQUHAwEwHQYDVR0OBBYEFEVrmsQhAMK2qSsJKg2C\n/kS7MwBOMB8GA1UdIwQYMBaAFGtNJhVm+BwyxHDSCK5kfLBFHrbjMA0GCSqGSIb3\nDQEBCwUAA4IBAQBnjbWTyB0B7aklc7tQC34XXZEJeKHKJ398wzUgprCvc8qIsMad\nOKSVq2NzxtAsowPk3v6Uoc3W3X2KrF/VJY4ZTqIUQ8/3fIar+QHcfxH77nDEiVZp\n7dDrTfifCEGgHmZQ8uhuejYVpxaUDwAPTaPuUI4uMwlNQWr031wKhTCPRdjEW+ZG\nvd70TlIn1vfckFUr9Xh2Ezuy6+IJcoXFKtvlh6K+5A/wKhTk3kr/LGyFuuPVni4r\n4K/KVQdPI87A4qzVOtRE7IBVrmhgpWAZm9tWV+MLL11LTvdkJdwVsx6/hPTseQWY\nNhp5+iGvrRLG5Sr/t07q7V+jRqw6nqGk7eVa\n-----END CERTIFICATE-----\n";
const LEAF_KEY = "-----BEGIN " + "PRIVATE KEY-----\nMIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQCxTIlgtGyr1Fdl\nAExNjV2JfMW7MLrtQnN7pGWwqerGBtGIWPpiclEek53IgLSvjUBn443ZB7yBC67a\nk44A/X1yHsam90AzQpDwDOX+1HHB2wxVfQcvJeJe/NB8W+xCsR/+wdCoX/pQthN/\nQBSycth4vV8ZhF+YwNyvu5y+AvW8oSGe+8+ZpAjupQnZYkFjtGoPFuXMzO8JjG5f\nLtxTS/FL5GsPwxt3L/734p7VkTaYUbiIeh6CQ4eXRF6ZuJJ7CN8yd49K1jnGNFe7\nm5NFWU3OgNO1mQpm6kbBNQkm+yKnS3dFlc0HWSdgdwuLbEi2PHPuJkiSP2MWMWkV\nZWAYfzndAgMBAAECggEADchD05si6XaPtp+/zrWDBGmJG2SN21yzinR8nS+QOwWT\nqzQzfoyhZq2V8dyjbxQdYhYL1EeoLSXh2UboHoaWBlWDHr6QpItzpd1y0YzlLOsg\nudKGyPD6eGTRtiEVLBgFwzGAzV3soPKOcHFkSnzn+/bImjyyi7bOUPDWHeUwAhIp\nQcjAuAW/BaUYgILll246Po41JG3KERLQlV7e6Xl3dBgLTdMLb/+MaKyb62lvqh6e\nfJJaP31SW8VzZ3+ngUOHd5S6yxNjamBus7wibxcMgucxHU7xTg26cfJ3LK7YYuHH\np2OK9/L35DcE4qEGqDYj0QibqCIO7daWOkTnHHgXwQKBgQDoczi+62/QZLMj8MQX\n1d90XEX1Rn+YydlgFprk0S3CZeFBHMIRu6oweqBoP2e6Mrv1ZlUyTUBar9Qvftrg\nw4z3MADRnzkSclo/TrlQW1DbDhS/cgbC72UrLIfhxfi5RAwnSVPNNUHtPDCZ64aJ\nmkHU8wezoGtR6K4wPvSScvtBvQKBgQDDQu1GdaYpPjypwPNH9tBT9CtHk4vmEm4N\n5bZ/65/bjizNJMJpu8ZOt39wP2mGq5HDEtNzcEEEGJ4hCZOzVDARKLgyvPdacaID\nHF2xU++x5L4v7T0S+wxhq8vGdr3d6BnGEKZH57OWvmWxyWib5aS97SdXRoOwTOsP\nluSCtGeKoQKBgHL16S6jCd2qr94qiRCwuZ62s/KmNxy9V0BqbZiUy2jFMi4dpu1W\nPslTHFnyYb54sPSg86m5AwbWxr3moyFeFS17FCyX7oXtAC0nJgdT4h00TZaRMj7e\nXs6Ha3yBiI031jrnzQZEPKKzjeXR0evj2oMS3tA7mlgcF2nM+PAk5ZaRAoGBALBo\nYcfbeKAgS1wuJ10n3jVLDmLfKXBVzDogBA50CPup6k34XPB7pgDuBWOa1rLFhK4R\n7xmHHCYgO5Sre1Zzw+1stWWZlXuP2Agpc3hG1fIJL85K7neceiYvuK14D7dQ/yAT\nYLbr3TNelq/Vv/3ArmKsxHM0ELuR8ngmIhL3++ehAoGBAKNhG6+Yigw8qo0jrDKG\nEKXYSWtLQplYQFnQZNi96bPVQ31rzgyRp1VP2Pvg8EEQU0ctg03FLw5wRao/q2N8\nixQe6GKSP2NnrRJDPbsHEDSkYi7NAwU0v7abFtKV8xpJyOvVfG4hG2eYo4EOovig\n09qJxJhVuNRiSfy1vVc9RzU3\n-----END PRIVATE KEY-----\n";
const CA = "-----BEGIN CERTIFICATE-----\nMIIDHzCCAgegAwIBAgIUdahrcSQHicKYrW4feJhExL7rozQwDQYJKoZIhvcNAQEL\nBQAwFjEUMBIGA1UEAwwLdHNuIHRlc3QgQ0EwIBcNMjYxMjAzMjAyNDQ1WhgPMjEy\nNjExMDkyMDI0NDVaMBYxFDASBgNVBAMMC3RzbiB0ZXN0IENBMIIBIjANBgkqhkiG\n9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4eJOYVcvPz5BxPFf0xdGnfR2tWUQDX/agkAp\nztAudDbfpDrqLBrAlZEd36SbcIPfuLlne7+lecUtdYRS+ds2Wzc+umz2ASb7ZkV8\ndGJgX6lYdD0eL3vqANrW1bbyTbcy5q51XBuAn5CikcaXJJ1DmnHKmShGiItbEGvq\niZtIRYNW30YT1IN+bsK5XifNZe0ByBAdjuNcxDEVj+5J1TGv/mTQ9Uv6ym+uaVkf\nR+s/PNf4tMV4/BeWHXiULAM+EKBs7YYLN/cGAYGbkeiQVPYP4ktBzwy1yXnt4Ix7\nXuVypvxOOaLkZycBN/VhZSL2VOTSpITPjMuC308RaHgqu9lXMwIDAQABo2MwYTAd\nBgNVHQ4EFgQUa00mFWb4HDLEcNIIrmR8sEUetuMwHwYDVR0jBBgwFoAUa00mFWb4\nHDLEcNIIrmR8sEUetuMwDwYDVR0TAQH/BAUwAwEB/zAOBgNVHQ8BAf8EBAMCAQYw\nDQYJKoZIhvcNAQELBQADggEBAIM1rr76bbm6rD7cIDARY1vQvtukYGDsZ1B6PKGB\n+E4zCDLqHuicNW9GS0/wnKOwRTJhOGSMD+lsAuItKQzP1ZYSny6X8UTI8uHChi09\nbKqrNVILrKUg8e3CAzKCG0uJqHxzNE3LBL+s+NAVAkNFlKoAFTGXh+Ba8apC8xOj\nTva/CrWsI9dMVI3EQk4MISV7Y1EWuCaRoLH0Y9q5bHUxmyrfA9rayDAho3rlVGvh\nEB1MAbTZdLVtgcajFazn/fuEThyJvG/dgAAYudWiy87MYn5nk5HemaNUbDWEpVsi\nLjjsLvjP5bLRRXpFtEqJl55AHW9QWNxFpPePLwxKVkEVf+Q=\n-----END CERTIFICATE-----\n";

function serve(key: string, cert: string): Promise<tls.Server> {
  const server = tls.createServer({ key: key, cert: cert }, (sock) => {
    sock.on("error", () => {});
    sock.once("data", () => {
      sock.end("HTTP/1.1 204 No Content\r\nConnection: close\r\n\r\n");
    });
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function portOf(s: tls.Server): number {
  const a = s.address();
  if (a === null || typeof a === "string") throw new Error("no address");
  return a.port;
}

function attempt(label: string, opts: https.RequestOptions): Promise<void> {
  return new Promise((resolve) => {
    const req = https.request(opts, (res) => {
      const sock = res.socket as tls.TLSSocket;
      // (authorizationError is not printed: @types/node declares it an Error, Node and tsn hold the code string)
      console.log(label, "status", res.statusCode, "authorized=" + sock.authorized);
      res.resume();
      res.on("end", () => resolve());
    });
    req.on("error", (e: Error & { code?: string }) => {
      console.log(label, "error", e.name, e.code, e.message);
      resolve();
    });
    req.end();
  });
}

async function main(): Promise<void> {
  const expired = await serve(EXPIRED_KEY, EXPIRED);
  const good = await serve(LEAF_KEY, LEAF);
  const pe = portOf(expired);
  const pg = portOf(good);

  await attempt("expired, trusted", { host: "localhost", port: pe, path: "/", ca: EXPIRED });
  await attempt("expired, untrusted", { host: "localhost", port: pe, path: "/" });
  await attempt("expired, insecure", { host: "localhost", port: pe, path: "/", rejectUnauthorized: false });
  await attempt("wrong ip", { host: "127.0.0.1", port: pg, path: "/", ca: CA, servername: "localhost.invalid" });
  const agent = new https.Agent({ keepAlive: true });
  await attempt("agent unknown issuer", { host: "localhost", port: pg, path: "/", agent });
  await attempt("agent with ca", { host: "localhost", port: pg, path: "/", agent, ca: CA });
  agent.destroy();
  expired.close();
  good.close();
}

main();

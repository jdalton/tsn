// Tests default ports: a port equal to the protocol's default port is not written out, and other ports are kept.
function describe(address: string): string {
  const u = new URL(address);
  const port = u.port === "" ? "(默认)" : u.port;
  return u.protocol + " 主机 " + u.host + " 端口 " + port + " -> " + u.href;
}

const addresses = [
  "http://example.com:80/",
  "http://example.com:8080/",
  "https://example.com:443/",
  "https://example.com:80/",
  "ws://example.com:80/chat",
  "wss://example.com:443/chat",
  "wss://example.com:444/chat",
  "ftp://files.example.com:21/pub",
  "ftp://files.example.com:2121/pub",
  "http://example.com:0080/",
  "http://example.com:/",
  "http://example.com:65535/",
  "http://example.com:0/",
  "custom://example.com:80/",
];
for (const a of addresses) console.log(describe(a));

// The port is used as a number.
let sum = 0;
for (const a of addresses) {
  const p = new URL(a).port;
  if (p !== "") sum += Number(p);
}
console.log("端口之和", sum);

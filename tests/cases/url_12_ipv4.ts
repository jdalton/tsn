// Tests IPv4 hosts: decimal, hex, octal, and fewer-than-four-part spellings are all normalized to a.b.c.d; out-of-range ones are invalid addresses.
const hosts = [
  "192.168.1.1",
  "127.1",
  "127.0.1",
  "0x7f.0.0.1",
  "0x7F000001",
  "017700000001",
  "2130706433",
  "0300.0250.0.01",
  "1.2.3.4.",
  "0.0.0.0",
  "255.255.255.255",
  "0xffffffff",
  "256.1.1.1",
  "1.2.3.256",
  "1.2.3.4.5",
  "4294967296",
  "1.2.3.08",
  "0x.0x.0x.0x",
  "1..2",
  "1.2.3.4x",
  "a.1.2.3",
];
for (const h of hosts) {
  const address = "http://" + h + "/";
  if (URL.canParse(address)) console.log(h, "->", new URL(address).hostname);
  else console.log(h, "-> 无效");
}

// Private-network address detection.
function isPrivate(address: string): boolean {
  const parts = new URL(address).hostname.split(".");
  if (parts.length !== 4) return false;
  const a = Number(parts[0]);
  const b = Number(parts[1]);
  return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}
console.log(isPrivate("http://10.1.2.3/"), isPrivate("http://0xC0A80001/"), isPrivate("http://8.8.8.8/"), isPrivate("http://example.com/"), isPrivate("http://172.20.1/"));

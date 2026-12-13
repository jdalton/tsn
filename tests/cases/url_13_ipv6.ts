// Tests IPv6 hosts: an address in brackets is normalized to lowercase, leading zeros removed, and the longest run of zeros collapsed to ::; malformed ones are invalid.
const hosts = [
  "[::1]",
  "[::]",
  "[2001:DB8::1]",
  "[2001:0db8:0000:0000:0000:0000:0000:0001]",
  "[2001:db8:0:0:1:0:0:1]",
  "[1:0:0:2:0:0:0:3]",
  "[1:2:3:4:5:6:7:8]",
  "[0:0:0:0:0:0:0:0]",
  "[fe80::1ff:fe23:4567:890a]",
  "[::ffff:192.168.1.1]",
  "[::192.168.1.1]",
  "[1::]",
  "[1:2:3:4:5:6:7::]",
  "[::1]:8080",
  "[1:2:3:4:5:6:7:8:9]",
  "[1::2::3]",
  "[12345::]",
  "[::1",
  "[g::1]",
  "[::1.2.3]",
  "[::256.1.1.1]",
  "[]",
];
for (const h of hosts) {
  const address = "http://" + h + "/x";
  if (URL.canParse(address)) {
    const u = new URL(address);
    console.log(h, "->", u.hostname, u.port === "" ? "" : "端口 " + u.port);
  } else {
    console.log(h, "-> 无效");
  }
}

// host keeps the brackets, and origin does too.
const u = new URL("https://[2001:db8::8a2e:370:7334]:8443/api");
console.log(u.host, u.origin, u.href);

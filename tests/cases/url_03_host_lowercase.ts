// Tests hostname normalization: hostnames of special schemes are lowercased, and so are scheme names; the case of the path and query is left unchanged.
const inputs = [
  "HTTP://WWW.Example.COM/Path/To/Page?Q=Yes#Top",
  "hTTps://API.Example.Org:8443/V1/Users",
  "WS://Chat.EXAMPLE.net/Room",
  "FTP://Files.Example.COM/Readme.TXT",
  "http://EXAMPLE.com./trailing-dot",
  "http://a.B.c.D.e/",
];
for (const s of inputs) {
  const u = new URL(s);
  console.log(u.protocol, u.hostname, u.pathname + u.search + u.hash);
}

// Different spellings of the same site have the same host after normalization.
function sameSite(a: string, b: string): boolean {
  return new URL(a).host === new URL(b).host;
}
console.log(sameSite("http://Example.com/a", "http://EXAMPLE.COM/b"));
console.log(sameSite("http://example.com:80/a", "http://example.com/b"));
console.log(sameSite("http://example.com:81/a", "http://example.com/b"));
console.log(sameSite("http://www.example.com/", "http://example.com/"));

// Hostnames of non-special schemes are not case-changed.
const custom = new URL("git://GitHub.COM/Owner/Repo.git");
console.log(custom.hostname, custom.pathname);

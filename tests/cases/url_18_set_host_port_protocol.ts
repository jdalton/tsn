// Tests setting hostname, host, port, protocol: valid values take effect, invalid values are silently ignored (no exception thrown).
const u = new URL("http://example.com:8080/path?q=1");

u.port = "9090";
console.log(u.href);
u.port = "80";
console.log(u.href, "[" + u.port + "]");
u.port = "443";
console.log(u.href);
u.port = "";
console.log(u.href);
u.port = "12abc";
console.log(u.port);
u.port = "abc";
console.log(u.port);
u.port = "70000";
console.log(u.port);

u.hostname = "Other.Example.ORG";
console.log(u.href);
u.hostname = "with space";
console.log(u.hostname);
u.hostname = "new.example.com:1234";
console.log(u.host);
u.hostname = "";
console.log(u.hostname);

u.host = "api.example.net:3000";
console.log(u.href);
u.host = "plain.example.net";
console.log(u.host, u.port);
u.host = "[::1]:99";
console.log(u.host, u.hostname, u.port);

u.protocol = "https";
console.log(u.href);
u.protocol = "ws:";
console.log(u.protocol);
u.protocol = "mailto";
console.log(u.protocol);
u.protocol = "1bad";
console.log(u.protocol);

// When changing the scheme, if the port happens to be the new scheme's default port it is no longer written out.
const v = new URL("http://example.com:443/");
v.protocol = "https";
console.log(v.href);

// Move a batch of addresses to the test environment.
function toStaging(address: string): string {
  const s = new URL(address);
  s.hostname = "staging." + s.hostname;
  s.port = "8443";
  s.protocol = "https:";
  return s.href;
}
console.log(toStaging("http://shop.example.com/cart"));
console.log(toStaging("http://api.example.com:8080/v1/items?limit=5"));

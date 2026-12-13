// Tests the parts of a URL: split a complete address apart and print each item.
const u = new URL("https://alice:s3cret@shop.example.com:8443/catalog/items/42?color=red&size=m#reviews");

console.log("href     =", u.href);
console.log("protocol =", u.protocol);
console.log("username =", u.username);
console.log("password =", u.password);
console.log("host     =", u.host);
console.log("hostname =", u.hostname);
console.log("port     =", u.port);
console.log("pathname =", u.pathname);
console.log("search   =", u.search);
console.log("hash     =", u.hash);
console.log("origin   =", u.origin);

// Missing parts are empty strings, not undefined.
const bare = new URL("http://example.org");
console.log(bare.href, bare.pathname);
console.log(bare.username === "", bare.password === "", bare.port === "", bare.search === "", bare.hash === "");
console.log(bare.pathname.length, bare.host.length);

// The lengths of the parts add up correctly.
const parts = [u.protocol, "//", u.username, ":", u.password, "@", u.host, u.pathname, u.search, u.hash];
let total = 0;
for (const p of parts) total += p.length;
console.log(total === u.href.length, total);

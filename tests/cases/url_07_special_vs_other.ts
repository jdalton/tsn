// Tests the difference between special and other schemes: http/https/ws/wss/ftp/file must have a host and a path of at least /; other schemes are left as-is.
function summary(s: string): string {
  const u = new URL(s);
  return u.protocol + " host=[" + u.host + "] path=[" + u.pathname + "] origin=" + u.origin;
}

console.log(summary("http://example.com"));
console.log(summary("https://example.com?x=1"));
console.log(summary("ftp://example.com#frag"));
console.log(summary("custom://example.com"));
console.log(summary("custom://example.com?x=1"));
console.log(summary("custom:/just/a/path"));
console.log(summary("custom:opaque/part"));
console.log(summary("custom://"));
console.log(summary("custom:///three"));

// Extra or missing slashes in special schemes are still recognized.
console.log(new URL("http:example.com/a").href);
console.log(new URL("http:/example.com/a").href);
console.log(new URL("http:///example.com/a").href);
console.log(new URL("http:////example.com/a").href);

// In other schemes the number of slashes is significant.
console.log(new URL("custom:a/b").href);
console.log(new URL("custom:/a/b").href);
console.log(new URL("custom://a/b").href);
console.log(new URL("custom:///a/b").href);

// A special scheme without a host is invalid; other schemes allow it.
console.log(URL.canParse("http://"), URL.canParse("https:///"), URL.canParse("custom://"), URL.canParse("custom:"));

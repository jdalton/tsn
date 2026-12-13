// Tests origin: scheme plus host plus port; the origin of addresses like file: and data: is "null"; blob: takes the inner address's.
const samples = [
  "http://example.com/a/b?c#d",
  "https://user:pw@example.com:8443/",
  "https://example.com:443/",
  "ws://chat.example.com/room",
  "wss://chat.example.com:9443/room",
  "ftp://files.example.com/pub",
  "file:///etc/hosts",
  "data:text/plain,hi",
  "mailto:a@b.c",
  "custom://host:1/x",
  "blob:https://app.example.com/550e8400-e29b",
  "blob:http://localhost:3000/abc",
  "blob:ftp://x/y",
  "blob:opaque",
  "http://[::1]:8080/",
  "http://127.1/",
];
for (const s of samples) console.log(new URL(s).origin, "<-", s);

// Same-origin detection.
function sameOrigin(a: string, b: string): boolean {
  const x = new URL(a).origin;
  return x !== "null" && x === new URL(b).origin;
}
console.log(sameOrigin("https://example.com/a", "https://example.com:443/b"));
console.log(sameOrigin("https://example.com/a", "http://example.com/a"));
console.log(sameOrigin("https://example.com/a", "https://www.example.com/a"));
console.log(sameOrigin("https://example.com:444/a", "https://example.com/a"));
console.log(sameOrigin("file:///a", "file:///a"));

// Group and count links by origin.
const counts = new Map<string, number>();
const links = ["https://a.example/1", "https://a.example/2", "http://a.example/3", "https://b.example/1", "https://a.example:443/4"];
for (const l of links) {
  const o = new URL(l).origin;
  counts.set(o, (counts.get(o) ?? 0) + 1);
}
for (const [o, n] of counts) console.log(o, n);

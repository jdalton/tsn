// Tests invalid addresses: new URL throws TypeError (with message "Invalid URL"), and the program can catch it and keep running.
const candidates = [
  "https://example.com/ok",
  "",
  "not a url",
  "/relative/only",
  "//no-scheme.example.com",
  "http://",
  "http:///",
  "http://exa mple.com",
  "http://example.com:port/",
  "http://example.com:99999/",
  "http://user@/path",
  "http://[::1/",
  "http://a<b/",
  "http://a%00b/",
  "1http://example.com",
  "http://256.256.256.256/",
  "mailto:someone@example.com",
  "x:",
  ":missing-scheme",
  "http://example.com:80:80/",
];

let good = 0;
let bad = 0;
for (const c of candidates) {
  try {
    const u = new URL(c);
    good++;
    console.log("有效", "[" + c + "]", u.protocol);
  } catch (e) {
    bad++;
    if (e instanceof TypeError) console.log("无效", "[" + c + "]", e.name + ": " + e.message);
    else console.log("无效", "[" + c + "]", "别的错误");
  }
}
console.log("有效", good, "无效", bad);

// An invalid base URL is also an error.
try {
  new URL("/path", "also not a url");
  console.log("不该到这里");
} catch (e) {
  console.log(e instanceof TypeError, e instanceof Error, String(e));
}

// A relative URL without a base is an error; with one it is fine.
function parseOr(s: string, fallback: string): string {
  try {
    return new URL(s).href;
  } catch {
    return new URL(s, fallback).href;
  }
}
console.log(parseOr("/docs", "https://example.com"));
console.log(parseOr("ftp://x/y", "https://example.com"));

import { parseURL, stringifyParsedURL, parseQuery, withQuery, joinURL, normalizeURL, encodeHost, withoutFragment } from "./src/index";

// 解析 / 拼接 / 规范化 URL，各 2 万轮
const urls = ["https://example.com/foo/bar?x=1&y=2#h", "//cdn.example.com/lib.js", "/rel/path?q=a+b", "http://u:p@h.com:8080/p/../q", "https://bücher.de/päth?q=ü"];
const t0 = Date.now();
let n = 0;
for (let i = 0; i < 20000; i++) {
  const u = urls[i % urls.length];
  const p = parseURL(u);
  n += stringifyParsedURL(p).length;
  n += Object.keys(parseQuery(p.search)).length;
  n += withQuery(u, { a: i, b: "x y" }).length;
  n += joinURL("/base", "a", String(i), "b").length;
  n += normalizeURL(u).length;
  n += encodeHost("münchen.de").length + withoutFragment(u).length;
}
console.log(n);
console.error("ufo", Date.now() - t0);

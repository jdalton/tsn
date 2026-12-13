// Tests instanceof and storing in unknown: recognize URL and URLSearchParams among a heap of mixed values.
const things: unknown[] = [new URL("http://example.com/a"), "http://example.com/b", new URLSearchParams("x=1"), 42, null, new Error("boom"), undefined, true];

function describe(v: unknown): string {
  if (v instanceof URL) return "URL " + v.pathname;
  if (v instanceof URLSearchParams) return "参数 " + v.toString();
  if (v instanceof Error) return "错误 " + v.message;
  if (typeof v === "string") return "字符串 " + v.length;
  if (typeof v === "number") return "数字 " + v;
  return "别的";
}
for (const t of things) console.log(describe(t));

let urls = 0;
let params = 0;
for (const t of things) {
  if (t instanceof URL) urls++;
  if (t instanceof URLSearchParams) params++;
}
console.log(urls, params);

// A URL is not a URLSearchParams, nor the reverse.
const u = new URL("http://example.com/?q=1");
const boxedUrl: unknown = u;
const boxedParams: unknown = u.searchParams;
console.log(boxedUrl instanceof URL, boxedUrl instanceof URLSearchParams, boxedParams instanceof URL, boxedParams instanceof URLSearchParams);
console.log(boxedUrl instanceof Error, typeof boxedUrl, typeof u, typeof u.searchParams);

// A function that accepts either a string or a URL.
function hostOf(target: string | URL): string {
  if (target instanceof URL) return target.host;
  return new URL(target).host;
}
console.log(hostOf("https://a.example:8443/x"), hostOf(new URL("https://b.example/y")));

function toUrl(target: string | URL): URL {
  return typeof target === "string" ? new URL(target) : target;
}
const same = toUrl(u);
console.log(same === u, toUrl("http://c.example/").hostname);

// Take it out and use it again.
const first = things[0];
if (first instanceof URL) {
  first.pathname = "/changed";
  console.log(first.href);
}

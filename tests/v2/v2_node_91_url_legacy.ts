// node:url's legacy API (v2 built-in module): the Url class and url.parse / url.resolve / url.format, in both the
// legacy UrlObject form and the WHATWG URL form. The output must match Node 24 byte for byte (the deprecation warnings
// url.parse / an invalid port raise are not printed by either: Node's own warning line carries its pid).
import url, { parse, resolve, format } from "node:url";

function show(v: unknown): string {
  if (v === null) return "null";
  if (v === undefined) return "undefined";
  if (typeof v === "object") return JSON.stringify(v);
  return JSON.stringify(v);
}

const FIELDS = ["protocol", "slashes", "auth", "host", "port", "hostname", "hash", "search", "query", "pathname", "path", "href"];

function fields(u: any): string {
  let out = "";
  for (const k of FIELDS) out += " " + k + "=" + show(u[k]);
  return out;
}

// ---- url.parse: the field set of a parsed URL ----
const cases: string[] = [
  "https://user:pass@Example.COM:8080/a/b?x=1&y=two#frag",
  "http://[::1]:8080/x?q#h",
  "http://[::1]/",
  "http://h:8x/p",
  "http://h:/p",
  "http://h",
  "http://h/",
  "http://user:p%40ss@h/p",
  "http://a@b@c/",
  "http://a@b?@c",
  "//host/path",
  "//host",
  "///a",
  "mailto:someone@example.com",
  "mailto:a@b?subject=hi",
  "file:///tmp/a%20b/c.txt",
  "file://host/tmp/x",
  "ftp://u:p@h:21/f",
  "ws://h/x",
  "javascript:alert(1)",
  "foo:bar/baz",
  "foo://h/x",
  "/a/./b/../c",
  "/a b/c",
  "/a'b/c",
  "a/b",
  "../a",
  "?x=1",
  "#f",
  "",
  "  /a  ",
  "http:\\a\\b",
  "/a?b#c",
  "/a#b?c",
  "http://h/p%2Fq",
  "http://h/",
  "HTTP://A/B",
  "http://h/a/../..",
];
for (const c of cases) {
  const u = parse(c);
  console.log("parse " + JSON.stringify(c) + fields(u));
}

// ---- the parsed query: a string, or querystring.parse's object ----
for (const c of ["http://h/p?x=1&y=2", "http://h/p?a=1&a=2", "http://h/p", "http://h/p?", "/p?x=1#h", "http://h/p?x=1#h"]) {
  const asString = parse(c);
  const asQuery = parse(c, true);
  console.log("query " + JSON.stringify(c), show(asString.query), show(asQuery.search), show(asQuery.query),
    asQuery.query !== null && typeof asQuery.query === "object" ? Object.keys(asQuery.query).join(",") : "-");
}

// ---- slashesDenoteHost: //host/path is a host only when asked ----
for (const c of ["//host/path", "//host", "///a", "//h/p?q#f", "//a@b/c"]) {
  const plain = parse(c);
  const slashed = parse(c, false, true);
  console.log("slashes " + JSON.stringify(c), show(plain.host), show(plain.hostname), show(plain.pathname), "|",
    show(slashed.protocol), show(slashed.slashes), show(slashed.auth), show(slashed.host), show(slashed.pathname), show(slashed.href));
}

// ---- url.parse of a Url object is a no-op; the Url class and its prototype methods ----
const once = parse("http://u:p@h:81/p?q=1#f");
console.log("identity", (parse as any)(once) === once, once instanceof (url as any).Url, typeof (url as any).Url,
  parse("http://h/") instanceof (url as any).Url);
const fresh = new (url as any).Url();
console.log("fresh", fields(fresh));
const reused = new (url as any).Url();
reused.parse("http://a/b?c#d");
console.log("reused", reused.href, reused.format());
const hosts = new (url as any).Url();
hosts.host = "[::1]:8080";
hosts.parseHost();
console.log("parseHost", show(hosts.hostname), show(hosts.port));

// ---- url.format: a Url, a UrlObject, a string, a WHATWG URL with options ----
console.log("format-url", format(once));
console.log("format-string", format("http://u:p@h:81/p?q=1#f"), format("http://a/b"), format("a/b?c#d"));
console.log("format-object", format({ protocol: "http", host: "x", pathname: "/" }),
  format({ protocol: "http", hostname: "h", port: 8080, pathname: "/p", query: { a: 1, b: ["x", "y"] }, hash: "f" }),
  format({ host: "h", pathname: "a b", search: "?q#x" }),
  format({ protocol: "file", pathname: "/a/b" }), format({ protocol: "mailto", pathname: "a@b" }), format({}));
console.log("format-auth", format({ protocol: "http", host: "h", auth: "u:p@ss", pathname: "/" }),
  format({ protocol: "http", host: "h", auth: "u s:p'w", pathname: "/" }));
const whatwg = new URL("http://u:p@h:8/p?q#f");
console.log("format-whatwg", format(whatwg), format(whatwg, {}), format(whatwg, { auth: false }),
  format(whatwg, { search: false }), format(whatwg, { fragment: false }), format(whatwg, { auth: false, search: false, fragment: false }));
console.log("format-parts", show(format({ protocol: "http:", hostname: "h", pathname: "/p" })),
  show(format({ protocol: "https", slashes: true, auth: "a:b", hostname: "h", port: "9", pathname: "p", search: "s", hash: "h" })),
  show(format({ pathname: "?a#b" })), show(format({ query: { a: "b c" } })), show(format([] as any)));

// ---- url.resolve ----
const bases = ["http://a/b/c", "http://a/b/c/", "http://a/", "http://a", "mailto:a@b", "file:///a/b", "foo:bar/baz", "/a/b"];
const relatives = ["../d", "./d", "d", "/x/y", "//h/p", "?q=1", "#f", "", "g?h#i", "../../../../x", "../..", ".", "..", "http://z/w", "mailto:c@d", "//a@b/c"];
for (const b of bases) {
  const row: string[] = [];
  for (const r of relatives) row.push(resolve(b, r));
  console.log("resolve " + JSON.stringify(b) + " " + JSON.stringify(row));
}
const chain: any = parse("http://a/b/c", false, true);
console.log("resolve-method", chain.resolve("../d"), chain.resolve("//h/p"), chain.resolve("/x"), chain.resolve(""), chain.href);

// ---- errors ----
for (const bad of [5, null, undefined, true, {}, []]) {
  try {
    (parse as any)(bad);
    console.log("parse-bad " + JSON.stringify(bad) + " no throw");
  } catch (e) {
    const err = e as Error & { code?: string };
    console.log("parse-bad", typeof bad, err.name, show(err.code), show(err.message));
  }
}
for (const bad of [5, null, undefined, true]) {
  try {
    (format as any)(bad);
    console.log("format-bad " + JSON.stringify(bad) + " no throw");
  } catch (e) {
    const err = e as Error & { code?: string };
    console.log("format-bad", typeof bad, err.name, show(err.code), show(err.message));
  }
}
try {
  (format as any)(new URL("http://h/"), 5);
} catch (e) {
  const err = e as Error & { code?: string };
  console.log("format-bad-options", err.name, show(err.code), show(err.message));
}

// ---- the module's shape: named exports and the default export are the same objects ----
console.log("shape", url.parse === parse, url.resolve === resolve, url.format === format,
  typeof (url as any).Url, typeof (url as any).resolveObject, typeof url.URL, typeof url.URLSearchParams,
  typeof url.fileURLToPath, typeof url.pathToFileURL, typeof url.urlToHttpOptions);
console.log("default", url.format({ protocol: "http", host: "d", pathname: "/" }), JSON.stringify(url.parse("http://h/p?q=1")));

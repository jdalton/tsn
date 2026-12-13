// Test URL and URLSearchParams imported from the "url" module: same class as the globals; here URLSearchParams can also be built from a Map.
import { URL as NodeURL, URLSearchParams as NodeParams } from "node:url";
import * as url from "url";

const a = new NodeURL("https://example.com:8443/a/b?x=1#h");
const b = new URL("https://example.com:8443/a/b?x=1#h");
console.log(a.href === b.href, a instanceof NodeURL, a instanceof URL, b instanceof NodeURL);
console.log(a.host, a.pathname, a.searchParams.get("x"));

const viaNs = new url.URL("/c?y=2", a);
console.log(viaNs.href, viaNs instanceof URL);
console.log(NodeURL.canParse("nope"), url.URL.canParse("http://ok/"));

const p = new NodeParams(new Map([["k", "v 1"], ["m", "n&o"]]));
p.append("z", "9");
console.log(p.toString(), p instanceof URLSearchParams, p.size);
const q = new url.URLSearchParams({ a: "1" });
const r = new NodeParams([["b", "2"]]);
const s = new NodeParams(p);
console.log(q.toString(), r.toString(), s.toString());

function describe(target: NodeURL | string): string {
  const t = typeof target === "string" ? new NodeURL(target) : target;
  return t.protocol + "//" + t.host;
}
console.log(describe(a), describe("ftp://files.example.org/x"));

// The global and imported ones can serve as base URLs for each other
console.log(new URL("x", a).href, new NodeURL("y", b).href);

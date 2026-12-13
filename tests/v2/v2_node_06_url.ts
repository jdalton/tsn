import { fileURLToPath, pathToFileURL, URL as U2 } from "node:url";
import url from "url";

const u = new URL("https://user:pw@Example.COM:8080/a/./b/../c%20d?x=1&y=two#frag");
console.log(u.href, u.origin, u.protocol, u.username, u.password, u.host, u.hostname, u.port, u.pathname, u.search, u.hash);
console.log(U2 === URL, url.URL === URL, URL.canParse("nope"), URL.canParse("/p", "http://h"), String(new URL("../x", "http://h/a/b/c")));
u.searchParams.append("z", "a b&c");
u.searchParams.set("x", "9");
console.log(u.search, u.searchParams.get("y"), u.searchParams.has("q"), [...u.searchParams.keys()].join(","), u.searchParams.size);
const sp = new URLSearchParams({ b: "2", a: "1" });
sp.sort();
console.log(sp.toString(), new URLSearchParams([["k", "v"], ["k", "w"]]).getAll("k").join("|"), new URLSearchParams("?q=%E2%82%AC+x").get("q"));
for (const [k, v] of new URLSearchParams("m=1&n=2")) console.log(k, v);
console.log(fileURLToPath("file:///tmp/a%20b/c.txt"), fileURLToPath(new URL("file:///x/y")), pathToFileURL("/tmp/hello world/é#?.txt").href, pathToFileURL("/a/b/").href);
try {
  fileURLToPath("http://x/y");
} catch (e) {
  console.log((e as { code: string }).code, (e as Error).message);
}
try {
  new URL("not a url");
} catch (e) {
  console.log((e as { code: string }).code, (e as Error).message);
}
console.log(JSON.stringify({ u: new URL("http://h/p?q") }));

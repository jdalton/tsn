// Tests setting href: the whole address is replaced and all parts plus searchParams update; setting an invalid address throws TypeError and the original is unchanged.
const u = new URL("http://first.example/a?x=1#h");
const params = u.searchParams;
console.log(u.host, params.get("x"), params.size);

u.href = "https://second.example:8443/b/c?y=2&z=3";
console.log(u.href);
console.log(u.protocol, u.host, u.pathname, u.search, "[" + u.hash + "]");
console.log(params.get("x"), params.get("y"), params.get("z"), params.size);
console.log(u.searchParams === params);

try {
  u.href = "not valid";
  console.log("不该到这里");
} catch (e) {
  console.log(e instanceof TypeError, e instanceof TypeError ? e.message : "");
}
console.log(u.href, params.size);

u.href = "   custom:opaque-data   ";
console.log(u.href, u.pathname, params.size);

// Process a batch of addresses in turn with the same object.
const worker = new URL("http://placeholder/");
let totalPath = 0;
for (const s of ["http://a.example/one", "http://b.example/two/three", "http://c.example/"]) {
  worker.href = s;
  totalPath += worker.pathname.length;
  console.log(worker.hostname, worker.pathname);
}
console.log(totalPath);

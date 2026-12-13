// new Request(url, another Request): hono's mount forwards the request onto the sub-app's path.
const a = new Request("http://x.test/app/hello?q=1", { method: "POST", headers: { "x-k": "v" }, body: "payload" });
const b = new Request("http://x.test/hello?q=1", a);
console.log(b.url, b.method, b.headers.get("x-k"));
b.text().then((t) => {
  console.log(t, a.bodyUsed);
  const g = new Request("http://x.test/a", { method: "GET" });
  const h = new Request(new URL("http://y.test/b"), g);
  console.log(h.url, h.method, h.body === null);
});

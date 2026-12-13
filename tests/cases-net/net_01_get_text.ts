// The simplest GET: status code, ok, status text, address, response headers, body.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const res = await fetch(base + "/echo?x=1&y=two");
  console.log("status", res.status);
  console.log("ok", res.ok);
  console.log("statusText", res.statusText);
  console.log("url", res.url === base + "/echo?x=1&y=two");
  console.log("redirected", res.redirected);
  console.log("type", res.type);
  console.log("content-type", res.headers.get("content-type"));
  console.log("x-echo", res.headers.get("X-Echo"));
  console.log("missing", res.headers.get("x-missing"));
  console.log("bodyUsed before", res.bodyUsed);
  const text = await res.text();
  console.log("bodyUsed after", res.bodyUsed);
  console.log(text.replace(/127\.0\.0\.1:\d+/, "HOST"));
}

main();

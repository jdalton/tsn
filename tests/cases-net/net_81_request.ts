// The Request object: created to inspect properties, read the body, clone, and hand to fetch (alone, and with an extra options object).
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

function attempt(label: string, f: () => void): void {
  try {
    f();
    console.log(label, "ok");
  } catch (e) {
    console.log(label, (e as Error).name, (e as Error).message);
  }
}

async function main(): Promise<void> {
  const r = new Request("http://Example.com:80/a/../b?x=1#frag");
  console.log(r.url, r.method, r.redirect, r.cache, r.credentials, r.mode, r.keepalive, JSON.stringify(r.integrity), r.referrer);
  console.log(r.signal.aborted, r.body === null, r.bodyUsed, [...r.headers].length);

  const p = new Request(base + "/echo", { method: "post", headers: { "X-Token": "abc" }, body: "payload 中文" });
  console.log(p.method, p.headers.get("x-token"), p.headers.get("content-type"), p.bodyUsed);
  const pc = p.clone();
  console.log(await pc.text(), pc.bodyUsed, p.bodyUsed);

  const res = await fetch(p);
  const echo = (await res.json()) as Echo;
  console.log(echo.method, echo.url, echo.headers["x-token"], echo.headers["content-type"], echo.body);
  console.log(p.bodyUsed);
  try {
    await fetch(p);
  } catch (e) {
    console.log("again", (e as Error).name, (e as Error).message);
  }

  // Taking a Request and adding options: the options override the original.
  const g = new Request(base + "/echo?q=1", { headers: { "X-A": "1" } });
  const res2 = await fetch(g, { method: "PUT", headers: { "X-B": "2" }, body: "new" });
  const e2 = (await res2.json()) as Echo;
  console.log(e2.method, e2.url, e2.headers["x-a"], e2.headers["x-b"], e2.body);

  // Building from another Request: the body is transferred over, and the original counts as used.
  const src = new Request(base + "/echo", { method: "POST", body: "moved" });
  const dst = new Request(src, { headers: { "X-C": "3" } });
  console.log(dst.method, dst.headers.get("x-c"), dst.headers.get("content-type"), src.bodyUsed, await dst.text());

  // Bytes as the request body.
  const b = new Request(base + "/echo", { method: "POST", body: new Uint8Array([111, 107]) });
  console.log(b.headers.get("content-type"), new Uint8Array(await b.clone().arrayBuffer()).length);
  const e3 = (await (await fetch(b)).json()) as Echo;
  console.log(e3.body, e3.headers["content-length"], e3.headers["content-type"]);

  // The signal follows the one passed in.
  const ctrl = new AbortController();
  const s = new Request(base + "/echo", { signal: ctrl.signal });
  console.log(s.signal === ctrl.signal, s.signal.aborted);
  ctrl.abort();
  console.log(s.signal.aborted);
  try {
    await fetch(s);
  } catch (e) {
    console.log("aborted", (e as Error).name);
  }

  attempt("relative", () => new Request("/x"));
  attempt("credentials in url", () => new Request("http://u:p@example.com/"));
  attempt("GET with body", () => new Request("http://example.com/", { body: "x" }));
  attempt("bad method", () => new Request("http://example.com/", { method: "bad method" }));
  attempt("CONNECT", () => new Request("http://example.com/", { method: "CONNECT" }));
  attempt("navigate", () => new Request("http://example.com/", { mode: "navigate" }));
  attempt("bad mode", () => new Request("http://example.com/", { mode: "bogus" as "cors" }));
  attempt("only-if-cached", () => new Request("http://example.com/", { cache: "only-if-cached" }));
  attempt("pair length", () => new Request("http://example.com/", { headers: [["a"]] as unknown as [string, string][] }));
}

main();

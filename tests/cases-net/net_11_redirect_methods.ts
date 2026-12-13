// How the method and body change on redirect: 301/302 for POST, and 303 for non-GET become GET and drop the body; 307/308 resend as-is.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

async function probe(method: string, status: number): Promise<void> {
  const res = await fetch(base + "/redirect/1?status=" + status, {
    method,
    body: "payload",
    headers: { "Content-Type": "application/json", "Content-Language": "en", "X-Keep": "yes" },
  });
  const e = (await res.json()) as Echo;
  console.log(method, status, "->", e.method, JSON.stringify(e.body), e.headers["content-type"] ?? "-", e.headers["content-language"] ?? "-", e.headers["content-length"] ?? "-", e.headers["x-keep"]);
}

async function main(): Promise<void> {
  for (const status of [301, 302, 303, 307, 308]) {
    await probe("POST", status);
    await probe("PUT", status);
    await probe("DELETE", status);
  }
  // GET and HEAD without a body.
  const r1 = await fetch(base + "/redirect/1?status=303");
  console.log(((await r1.json()) as Echo).method);
  const r2 = await fetch(base + "/redirect/1?status=303", { method: "HEAD" });
  console.log(r2.status, r2.redirected, r2.headers.get("x-echo"), JSON.stringify(await r2.text()));
}

main();

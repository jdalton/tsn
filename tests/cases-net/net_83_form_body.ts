// URLSearchParams as the request body (like OAuth token exchange): Content-Type is application/x-www-form-urlencoded;charset=UTF-8.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  headers: Record<string, string>;
  body: string;
}

async function tokenRequest(fields: Record<string, string>): Promise<Echo> {
  const res = await fetch(base + "/echo", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: new URLSearchParams(fields),
  });
  return (await res.json()) as Echo;
}

async function main(): Promise<void> {
  const e = await tokenRequest({ grant_type: "authorization_code", code: "a b&c=d", redirect_uri: "http://localhost:1455/auth/callback", verifier: "中文" });
  console.log(e.method, e.headers["content-type"], e.headers["content-length"], e.headers["accept"]);
  console.log(e.body);

  const params = new URLSearchParams();
  params.append("client_id", "x");
  params.append("scope", "read write");
  const init: RequestInit = { method: "POST", body: params, headers: { "Content-Type": "text/plain" } };
  const e2 = (await (await fetch(base + "/echo", init)).json()) as Echo;
  console.log(e2.headers["content-type"], e2.body);

  const r = new Response(new URLSearchParams("a=1&b=2"));
  console.log(r.headers.get("content-type"), await r.text());
  const q = new Request(base + "/echo", { method: "PUT", body: new URLSearchParams([["k", "v"]]) });
  console.log(q.headers.get("content-type"), await q.text());
}

main();

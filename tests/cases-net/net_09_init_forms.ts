// Several ways to write fetch's arguments: the address is a string or URL object; headers is an object, Headers, or an array; options are stored in a variable first.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

async function show(label: string, p: Promise<Response>): Promise<void> {
  const res = await p;
  const e = (await res.json()) as Echo;
  console.log(label, e.method, e.url, e.headers["x-a"] ?? "-", e.headers["x-b"] ?? "-", e.headers["content-type"] ?? "-", JSON.stringify(e.body));
}

async function main(): Promise<void> {
  // The address is a URL object.
  const u = new URL("/echo?from=url-object", base);
  await show("url object", fetch(u));
  u.searchParams.set("page", "2");
  await show("url object + init", fetch(u, { method: "POST", body: "b" }));

  // headers is a Headers object.
  const h = new Headers();
  h.set("X-A", "from-headers");
  h.append("X-B", "1");
  h.append("X-B", "2");
  await show("Headers", fetch(base + "/echo", { headers: h }));
  await show("Headers + body", fetch(base + "/echo", { method: "PUT", headers: h, body: "data" }));
  // The Headers passed in is not mutated (the default content-type is not added to it).
  console.log(h.has("content-type"), [...h.keys()].join(","));
  await show("new Headers inline", fetch(base + "/echo", { headers: new Headers({ "x-a": "inline" }) }));

  // headers is an array.
  await show("pairs", fetch(base + "/echo", { headers: [["X-A", "from-pairs"], ["x-b", "p1"], ["X-B", "p2"]] }));
  const pairs: [string, string][] = [["x-a", "pairs-var"]];
  await show("pairs variable", fetch(base + "/echo", { method: "DELETE", headers: pairs }));

  // headers is an object stored in a variable.
  const rec: Record<string, string> = { "X-A": "from-record" };
  rec["x-b"] = "added later";
  await show("record variable", fetch(base + "/echo", { headers: rec, method: "PATCH", body: "{}" }));

  // Properties use shorthand.
  const method = "POST";
  const body = JSON.stringify({ k: 1 });
  const headers = new Headers({ "content-type": "application/json", "x-a": "shorthand" });
  await show("shorthand", fetch(base + "/echo", { method, headers, body }));

  // Options without headers, empty options.
  await show("no headers", fetch(base + "/echo", { method: "POST", body: "plain" }));
  await show("empty init", fetch(base + "/echo", {}));
  // body: null、signal: undefined
  await show("null body", fetch(base + "/echo", { method: "POST", body: null }));
}

main();

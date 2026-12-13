// Request headers: ones you set yourself, ones filled in by default, name casing, overriding defaults.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

function show(label: string, h: Record<string, string>): void {
  const keys = Object.keys(h).filter((k) => k !== "host");
  console.log(label);
  for (const k of keys) console.log("  " + k + ": " + h[k]);
}

async function main(): Promise<void> {
  const r1 = await fetch(base + "/echo");
  show("默认的请求头", ((await r1.json()) as Echo).headers);

  const r2 = await fetch(base + "/echo", {
    headers: { Authorization: "Bearer abc.def", "X-Custom-Header": "Some Value", "x-lower": "v", ACCEPT: "application/json" },
  });
  show("自己给的请求头", ((await r2.json()) as Echo).headers);

  // Override the default user-agent, accept-encoding, accept-language.
  const r3 = await fetch(base + "/echo", {
    headers: { "User-Agent": "tsn-test/1.0", "Accept-Encoding": "identity", "Accept-Language": "zh-CN" },
  });
  show("覆盖默认值", ((await r3.json()) as Echo).headers);

  // Whitespace at both ends of the value is trimmed; the value may contain non-ASCII Latin-1 characters.
  const r4 = await fetch(base + "/echo", { headers: { "x-trim": "  padded value \t", "x-latin": "café" } });
  const h4 = ((await r4.json()) as Echo).headers;
  console.log(JSON.stringify(h4["x-trim"]), h4["x-latin"].length);

  // Request headers stored in a variable.
  const headers: Record<string, string> = {};
  headers["x-one"] = "1";
  headers["x-two"] = "2";
  const r5 = await fetch(base + "/echo", { method: "PUT", headers, body: "data" });
  const e5 = (await r5.json()) as Echo;
  console.log(e5.method, e5.headers["x-one"], e5.headers["x-two"], e5.body);
}

main();

// POST a piece of JSON with Content-Type; the server reports back exactly what it received.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

interface Payload {
  name: string;
  tags: string[];
  count: number;
  nested: { on: boolean; note: string };
}

async function main(): Promise<void> {
  const payload: Payload = { name: "测试", tags: ["a", "b", "c"], count: 3, nested: { on: true, note: "带 \"引号\" 和\n换行" } };
  const res = await fetch(base + "/echo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  console.log(res.status, res.ok);
  const echo = (await res.json()) as Echo;
  console.log("method", echo.method);
  console.log("url", echo.url);
  console.log("content-type", echo.headers["content-type"]);
  console.log("content-length", echo.headers["content-length"]);
  const back = JSON.parse(echo.body) as Payload;
  console.log(back.name, back.tags.join("|"), back.count, back.nested.on, JSON.stringify(back.nested.note));
  console.log("same", echo.body === JSON.stringify(payload));

  // A string body without Content-Type: the default is text/plain;charset=UTF-8.
  const res2 = await fetch(base + "/echo", { method: "POST", body: "plain text body" });
  const echo2 = (await res2.json()) as Echo;
  console.log("default content-type", echo2.headers["content-type"]);
  console.log("body", echo2.body);

  // Empty-string body, no body.
  const res3 = await fetch(base + "/echo", { method: "POST", body: "" });
  const echo3 = (await res3.json()) as Echo;
  console.log("empty body", echo3.headers["content-length"], echo3.headers["content-type"], JSON.stringify(echo3.body));
  const res4 = await fetch(base + "/echo", { method: "POST" });
  const echo4 = (await res4.json()) as Echo;
  console.log("no body", echo4.headers["content-length"], echo4.headers["content-type"], JSON.stringify(echo4.body));
}

main();

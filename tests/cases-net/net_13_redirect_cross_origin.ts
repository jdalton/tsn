// When redirecting to another origin (different hostname), authorization and cookie are not carried over; same-origin redirects carry them.
const port = process.env.TSN_NET_HTTP;
const base = "http://127.0.0.1:" + port;
const other = "http://localhost:" + port;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

async function main(): Promise<void> {
  const headers: Record<string, string> = { Authorization: "Bearer secret", Cookie: "sid=1", "X-Keep": "kept" };
  const same = await fetch(base + "/redirect/1", { headers });
  const e1 = (await same.json()) as Echo;
  console.log("same origin", e1.headers["authorization"] ?? "-", e1.headers["cookie"] ?? "-", e1.headers["x-keep"] ?? "-", e1.headers["host"] === "127.0.0.1:" + port);

  const cross = await fetch(base + "/redirect-to?url=" + other + "/echo", { headers });
  const e2 = (await cross.json()) as Echo;
  console.log("cross origin", e2.headers["authorization"] ?? "-", e2.headers["cookie"] ?? "-", e2.headers["x-keep"] ?? "-", e2.headers["host"] === "localhost:" + port);
  console.log(cross.redirected, cross.url === other + "/echo");
}

main();

import http from "node:http";
// the headers of a fetch response, as the daemon's local proxy copies them
const server = http.createServer((req, res) => { res.setHeader("x-one", "1"); res.setHeader("set-cookie", ["a=1", "b=2"]); res.writeHead(200, { "content-type": "application/json" }); res.end("{}"); });
server.listen(0, "127.0.0.1", async () => {
  const port = (server.address() as any).port;
  const r: Response = await fetch(`http://127.0.0.1:${port}/`, { redirect: "manual" });
  const copy: Record<string, string> = {};
  for (const [name, value] of r.headers.entries()) { if (name === "date") continue; copy[name] = value; }
  console.log(JSON.stringify(copy));
  for (const [name] of r.headers) if (name.startsWith("x-")) console.log(name);
  console.log([...r.headers.keys()].includes("x-one"), [...r.headers.values()].includes("1"));
  console.log(await r.text());
  const u = new URL("http://x/?b=1&a=2&b=3");
  console.log([...new Set([...u.searchParams.keys()])].sort().join());
  server.close();
});

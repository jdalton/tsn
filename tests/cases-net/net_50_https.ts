// HTTPS: the certificate is signed by the root certificate in NODE_EXTRA_CA_CERTS, so the handshake and validation both pass.
const port = process.env.TSN_NET_HTTPS;
const base = "https://127.0.0.1:" + port;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

async function main(): Promise<void> {
  const res = await fetch(base + "/echo");
  console.log(res.status, res.ok, res.url === base + "/echo");
  const echo = (await res.json()) as Echo;
  // Over https, the default accept-encoding additionally includes br.
  console.log(echo.method, echo.headers["accept-encoding"], echo.headers["host"] === "127.0.0.1:" + port);

  const r2 = await fetch("https://localhost:" + port + "/echo", { method: "POST", body: JSON.stringify({ secret: "通过 TLS 发的" }), headers: { "content-type": "application/json" } });
  const e2 = (await r2.json()) as Echo;
  console.log(e2.method, e2.body, e2.headers["host"] === "localhost:" + port);

  // Compression, redirects and streaming work the same over https.
  const r3 = await fetch(base + "/br");
  console.log(r3.headers.get("content-encoding"), (await r3.text()).length);
  const r4 = await fetch(base + "/redirect/3");
  console.log(r4.status, r4.redirected, r4.url === base + "/echo");
  await r4.text();
  const r5 = await fetch(base + "/slow?n=3&ms=20");
  const reader = r5.body!.getReader();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += new TextDecoder().decode(value);
  }
  console.log(JSON.stringify(text));
  // A somewhat larger body.
  const r6 = await fetch(base + "/big?n=500000");
  console.log((await r6.text()).length);
  // Redirecting from http to https.
  const r7 = await fetch("http://127.0.0.1:" + process.env.TSN_NET_HTTP + "/redirect-to?url=" + base + "/status/200?body=crossed");
  console.log(r7.redirected, r7.url.startsWith("https://"), await r7.text());
}

main();

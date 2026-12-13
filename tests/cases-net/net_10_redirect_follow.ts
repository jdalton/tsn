// Redirects: by default it follows, url is the final landing address, and redirected is true.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

function strip(u: string): string {
  return u.replace(base, "BASE");
}

async function main(): Promise<void> {
  for (const n of [1, 2, 5]) {
    const res = await fetch(base + "/redirect/" + n);
    const echo = (await res.json()) as Echo;
    console.log(n, res.status, res.redirected, strip(res.url), echo.method, echo.url);
  }
  // Various status codes used for redirects.
  for (const status of [301, 302, 303, 307, 308]) {
    const res = await fetch(base + "/redirect/2?status=" + status);
    console.log(status, res.status, res.redirected, strip(res.url));
    await res.text();
  }
  // A 3xx without Location: just an ordinary response.
  const r1 = await fetch(base + "/redirect-nowhere");
  console.log(r1.status, r1.ok, r1.redirected, strip(r1.url), await r1.text());
  // Relative addresses, addresses with a query string.
  const r2 = await fetch(base + "/redirect-to?url=" + "echo?from=relative");
  console.log(r2.status, r2.redirected, strip(r2.url));
  await r2.text();
  const r3 = await fetch(base + "/redirect-to?url=" + base + "/status/201?body=absolute");
  console.log(r3.status, r3.redirected, strip(r3.url), await r3.text());
  // The fragment (#…) in the address is not sent to the server and does not appear in res.url.
  const r4 = await fetch(base + "/echo?q=1#section");
  const e4 = (await r4.json()) as Echo;
  console.log(strip(r4.url), e4.url);
  // An address with no path: / is appended.
  const r5 = await fetch(base);
  console.log(strip(r5.url), r5.status);
  await r5.text();
}

main();

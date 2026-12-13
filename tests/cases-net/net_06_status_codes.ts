// Various status codes: ok, statusText, body; for status codes without a body, body is null.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const codes = [200, 201, 202, 204, 205, 400, 401, 403, 404, 409, 418, 429, 500, 502, 503];
  for (const code of codes) {
    const res = await fetch(base + "/status/" + code + "?body=body-of-" + code);
    const hasBody = res.body !== null;
    const text = await res.text();
    console.log(code, res.status, res.ok, JSON.stringify(res.statusText), hasBody, JSON.stringify(text));
  }
  // A status text you specify yourself.
  const r1 = await fetch(base + "/status/299?reason=Custom%20Reason&body=x");
  console.log(r1.status, r1.ok, r1.statusText, await r1.text());
  const r2 = await fetch(base + "/status/599?reason=Way%20Too%20Broken");
  console.log(r2.status, r2.ok, r2.statusText, JSON.stringify(await r2.text()));
  // 304 has no body.
  const r3 = await fetch(base + "/status/304");
  console.log(r3.status, r3.ok, r3.statusText, r3.body === null, JSON.stringify(await r3.text()));
  // A nonexistent path.
  const r4 = await fetch(base + "/no/such/path");
  console.log(r4.status, r4.ok, r4.statusText, await r4.text());
}

main();

// Sending many requests one after another (connections are reused); responses that are fully read or not read do not affect later requests.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  let total = 0;
  for (let i = 0; i < 60; i++) {
    const res = await fetch(base + "/status/200?body=n" + i);
    const text = await res.text();
    if (text === "n" + i) total += i;
  }
  console.log(total);

  // Not reading the response body, sending the next one directly.
  for (let i = 0; i < 10; i++) {
    const res = await fetch(base + "/status/200?body=ignored");
    if (res.status !== 200) console.log("unexpected", res.status);
  }
  console.log("unread bodies ok");

  // Various methods in turn.
  const methods = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];
  const seen: string[] = [];
  for (let round = 0; round < 3; round++) {
    for (const m of methods) {
      const res = m === "GET" || m === "OPTIONS" ? await fetch(base + "/echo", { method: m }) : await fetch(base + "/echo", { method: m, body: m + "-" + round });
      const echo = (await res.json()) as { method: string; body: string };
      seen.push(echo.method + ":" + echo.body);
    }
  }
  console.log(seen.join(" "));
  // HEAD: has response headers but no body.
  const head = await fetch(base + "/echo", { method: "HEAD" });
  console.log(head.status, head.headers.get("content-type"), head.body === null, JSON.stringify(await head.text()));
}

main();

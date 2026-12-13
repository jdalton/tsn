// Sending several requests at once: each completes independently, ordered by server speed; Promise.all / race / allSettled all work.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function timed(label: string, n: number, ms: number, order: string[]): Promise<string> {
  const res = await fetch(base + "/slow?n=" + n + "&ms=" + ms);
  const text = await res.text();
  order.push(label);
  return label + ":" + text.split("\n").length;
}

async function main(): Promise<void> {
  const order: string[] = [];
  // The slow one is sent first, the fast one second: the fast one comes back first.
  const results = await Promise.all([timed("slow", 3, 150, order), timed("medium", 2, 100, order), timed("fast", 1, 10, order)]);
  console.log(results.join(" "));
  console.log(order.join(" < "));

  // Send 20 at once.
  const many: Promise<Response>[] = [];
  for (let i = 0; i < 20; i++) many.push(fetch(base + "/status/200?body=item-" + i));
  const responses = await Promise.all(many);
  const texts = await Promise.all(responses.map((r) => r.text()));
  console.log(texts.length, texts[0], texts[19], texts.every((t, i) => t === "item-" + i));

  // race: the fastest wins (the slow one returns its response headers 200 ms late: fetch completes when it receives the response headers).
  const winner = await Promise.race([fetch(base + "/slow?n=2&ms=200&delay=200").then((r) => "slow " + r.status), fetch(base + "/status/201").then((r) => "fast " + r.status)]);
  console.log(winner);

  // allSettled: some succeed and some fail.
  const settled = await Promise.allSettled([fetch(base + "/status/200"), fetch("http://127.0.0.1:" + process.env.TSN_NET_CLOSED + "/"), fetch(base + "/status/500")]);
  for (const s of settled) {
    if (s.status === "fulfilled") console.log("fulfilled", s.value.status);
    else console.log("rejected", (s.reason as Error).message);
  }
}

main();

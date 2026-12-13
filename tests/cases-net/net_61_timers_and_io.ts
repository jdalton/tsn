// Network requests mixed with timers: while the request waits, timers fire normally; a timer created after the request returns counts from "now".
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  const log: string[] = [];
  // The response headers take about 300 ms; during that time the 50 ms and 150 ms timers fire first, and the 900 ms one fires after.
  setTimeout(() => log.push("timer 50"), 50);
  setTimeout(() => log.push("timer 150"), 150);
  setTimeout(() => log.push("timer 900"), 900);
  const res = await fetch(base + "/slow?delay=300&n=2&ms=10");
  log.push("headers");
  const text = await res.text();
  log.push("body " + text.split("\n").length);
  // After it returns, sleep another 100 ms: it should wake before the 900 ms one (timers count from "now", not from program start).
  await sleep(100);
  log.push("slept 100");
  await sleep(600);
  log.push("slept 600");
  console.log(log.join("\n"));

  // The ordering of microtasks, timers and network events.
  const order: string[] = [];
  const p = fetch(base + "/status/200").then((r) => {
    order.push("fetch");
    return r.text();
  });
  Promise.resolve().then(() => order.push("microtask"));
  order.push("sync");
  await p;
  await sleep(1);
  console.log(order.join(","));

  // A request sent without waiting for the result: the program ends only after it gets a result (an unread body does not keep it alive).
  fetch(base + "/slow?n=1&ms=50").then((r) => console.log("late", r.status));
  console.log("end of main");
}

main();

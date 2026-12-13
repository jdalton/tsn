// There is only one event loop: timers (including unref'd ones), child processes and network events all wait at once, each arriving on time;
// unref'd timers still fire while the program is alive, and when only they remain the program ends (same as Node).
import { spawn } from "node:child_process";
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

const log: string[] = [];
// Never fulfilled: the program should not be held up by it.
const never = setTimeout(() => console.log("不该出现：unref 过的长定时器"), 600000);
never.unref();
// An unref'd timer that fires while other work is still pending: it still runs.
const soon = setTimeout(() => log.push("unref 30"), 30);
soon.unref();
// unref'd and then ref'd again: holds the program until it runs.
const back = setTimeout(() => log.push("ref 回来 400"), 400);
back.unref();
back.ref();
// AbortSignal.timeout's internal timer is the same thing as unref: it does not hold the program up.
const sig = AbortSignal.timeout(600000);

let ticks = 0;
let ticking = true;
function tick(): void {
  ticks++;
  if (ticking) setTimeout(tick, 10);
}
setTimeout(tick, 10);

function child(): Promise<string> {
  return new Promise((resolve) => {
    const c = spawn("sh", ["-c", "sleep 0.15; echo child"]);
    let out = "";
    c.stdout.on("data", (d: Buffer) => {
      out += d.toString();
    });
    c.on("close", (code: number | null) => resolve(out.trim() + " " + code));
  });
}

async function main(): Promise<void> {
  const pa = fetch(base + "/slow?ms=250", { signal: sig }).then((r) => String(r.status));
  const pb = child();
  const pc = fetch(base + "/status/200?body=quick").then((r) => r.text());
  const [a, b, c] = await Promise.all([pa, pb, pc]);
  ticking = false;
  // During the 250 ms in which a child process and a slow request are both waiting, a 10 ms timer is not starved.
  console.log(a, b, c, ticks >= 10, sig.aborted);
  console.log(log.join(", "));
  setTimeout(() => console.log("最后：", log.join(", ")), 500);
}
main();

// fetch fails with no one to catch it: like any other unhandled rejection, the program exits nonzero (what was already printed stays).
const closed = "http://127.0.0.1:" + process.env.TSN_NET_CLOSED;

async function main(): Promise<void> {
  console.log("before");
  const res = await fetch(closed + "/");
  console.log("never printed", res.status);
}

main();
console.log("sync part done");

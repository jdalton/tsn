// awaiting an unknown: if it holds a Promise<void>, wait for it (result undefined); a non-Promise value is returned as-is
async function tick(log: string[]): Promise<void> { log.push("tick"); }
function maybe(n: number, log: string[]): unknown {
  if (n === 0) return tick(log);
  if (n === 1) return "plain";
  return 42;
}
async function main() {
  const log: string[] = [];
  for (let i = 0; i < 3; i++) {
    const v = await maybe(i, log);
    log.push(String(v));
  }
  console.log(log.join(","));
}
main();
Promise.resolve().then(() => console.log("other"));

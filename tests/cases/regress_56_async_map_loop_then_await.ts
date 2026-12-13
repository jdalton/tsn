// Previously a false positive: in an async function, if a Map / Set was iterated and there was a later await, it reported "await in a loop not supported yet" (the loop had already ended).
async function dump(m: Map<string, number>, s: Set<string>): Promise<number> {
  let total = 0;
  for (const [k, v] of m) { console.log(k, v); total += v; }
  await Promise.resolve();
  for (const x of s) console.log("set " + x);
  for (const k of m.keys()) total += k.length;
  await Promise.resolve();
  for (const v of m.values()) total += v;
  return total;
}
async function main(): Promise<void> {
  const m = new Map<string, number>([["a", 1], ["bb", 2]]);
  const s = new Set<string>(["x", "y"]);
  console.log(await dump(m, s));
  for (const [k, v] of m) console.log("main " + k + v);
  await Promise.resolve();
  console.log("after");
}
main();

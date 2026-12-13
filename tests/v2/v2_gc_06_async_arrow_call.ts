export {};
function junk(n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) { s += 1; }
  return s;
}
async function main() {
  try { await (async () => { throw new Error("boom " + junk(3)); })(); } catch (e) { console.log("caught", (e as Error).message); }
  const f = async () => "v" + junk(3);
  console.log(await f());
  const g = async () => { return "w" + junk(3); };
  console.log(await g());
}
main();

// An async function returns a Promise<number> held in unknown: previously the double's bytes were read as a dynamic value (typeof gave object); awaiting a Promise<string> held in unknown previously stopped
async function g(): Promise<unknown> {
  const x: unknown = Promise.resolve(5);
  return x;
}
async function main() {
  const v = await g();
  console.log(typeof v, v);
  const w = await Promise.race([new Promise<never>(() => {}), g()]);
  console.log(typeof w, w);
  const u: unknown = Promise.resolve("s");
  console.log(typeof (await u), await u);
}
main();

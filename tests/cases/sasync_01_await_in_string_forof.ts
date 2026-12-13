// await inside for-of over a string, in an async function: the loop state must survive the suspension
async function tick(c: string): Promise<string> {
  return c.toUpperCase();
}
async function main(): Promise<void> {
  const s = "héllo😀z";
  let out = "";
  for (const c of s) {
    out += await tick(c);
  }
  console.log(out);
}
main();

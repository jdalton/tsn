type MaybePromise = void | Promise<void>;
async function main() {
  const log: string[] = [];
  const vals: MaybePromise[] = [undefined, (async () => { log.push("a"); })(), undefined];
  await Promise.all(vals);
  log.push("done");
  console.log(log.join(","), vals.length);
}
main();

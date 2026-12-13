// Previously unsupported: Promise.all / allSettled / any with an empty array argument.
async function main(): Promise<void> {
  const a = await Promise.all<number>([]);
  console.log(a.length);
  a.push(3);
  console.log(a.length, a[0]);
  const jobs: Promise<string>[] = [];
  const b = await Promise.all(jobs);
  console.log(b.length);
  const s = await Promise.allSettled<number>([]);
  console.log(s.length);
  try { await Promise.any<number>([]); console.log("no"); } catch (e) { console.log("any rejected"); }
  const c = await Promise.all([Promise.resolve(1), Promise.resolve(2)]);
  console.log(c.join(","));
}
main().then(() => console.log("done"));

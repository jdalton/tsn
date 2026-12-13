// await inside for-of over a Map and a Set in an async function (entries added during the loop are visited too)
async function wait(n: number): Promise<number> {
  return n * 2;
}
async function main(): Promise<void> {
  const m = new Map<string, number>([["a", 1], ["b", 2]]);
  let sum = 0;
  for (const [k, v] of m) {
    sum += await wait(v);
    if (k === "a") m.set("c", 3);
    console.log(k, sum);
  }
  const st = new Set<number>([5, 6]);
  for (const x of st) {
    const y = await wait(x);
    console.log(x, y);
  }
}
main();

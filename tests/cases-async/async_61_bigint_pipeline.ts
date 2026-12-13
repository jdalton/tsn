// bigint in async functions: local variables saved across await, bigint stored in a Promise, a RangeError thrown asynchronously
function delay<T>(ms: number, v: T): Promise<T> {
  return new Promise<T>((resolve) => setTimeout(() => resolve(v), ms));
}
async function factorial(n: bigint): Promise<bigint> {
  let acc = 1n;
  for (let i = 2n; i <= n; i++) {
    acc *= i;
    if (i % 10n === 0n) await delay(1, 0);
  }
  return acc;
}
async function ratio(a: bigint, b: bigint): Promise<bigint> {
  const x = await delay(2, a);
  const y = await delay(1, b);
  return x / y;
}
async function main(): Promise<void> {
  const f30 = await factorial(30n);
  console.log(f30, typeof f30);
  const parts = await Promise.all([factorial(5n), factorial(25n), delay(3, 2n ** 64n)]);
  console.log(parts.join(" "));
  let sum = 0n;
  for (const p of parts) {
    sum += p;
    await delay(1, 0);
  }
  console.log(sum, await ratio(f30, parts[1]));
  try {
    console.log(await ratio(1n, 0n));
  } catch (e) {
    if (e instanceof RangeError) console.log("caught", e.message);
  }
  const m = new Map<bigint, string>();
  m.set(await factorial(21n), "21!");
  console.log(m.get(51090942171709440000n), m.get(1n));
  ratio(5n, 0n).catch((e) => {
    if (e instanceof Error) console.log("rejected", e.name);
  });
  const r = await factorial(22n).then((v) => v % 1000000007n);
  console.log(r);
}
main().then(() => console.log("done"));

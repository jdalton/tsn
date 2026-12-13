export {};
// async functions: await of values, promises and thenables; return values; errors become rejections
function delay(ms: number, v: string): Promise<string> {
  return new Promise((resolve) => setTimeout(() => resolve(v), ms));
}
async function add(a: number, b: number): Promise<number> {
  const x = await a;
  const y = await Promise.resolve(b);
  return x + y;
}
async function fails(msg: string): Promise<number> {
  await null;
  throw new RangeError(msg);
}
async function chain(): Promise<string> {
  const a = await delay(3, "slow");
  const b = await delay(1, "fast");
  return a + "+" + b;
}
const thenable = { then(res: (v: number) => void) { console.log("thenable.then called"); res(41); } };
async function main() {
  console.log("main start");
  console.log("add", await add(1, 2));
  try {
    await fails("bad value");
  } catch (e: any) {
    console.log("caught", e.name, e.message);
  }
  console.log("thenable", (await thenable) + 1);
  console.log("chain", await chain());
  const r = await Promise.all([add(1, 1), delay(2, "d"), 3]);
  console.log("all", r);
  const s = await Promise.allSettled([fails("x"), add(2, 2)]);
  const s0: any = s[0], s1: any = s[1];
  console.log("allSettled", s0.status, s0.reason.message, s1.status, s1.value);
  console.log("race", await Promise.race([delay(5, "late"), delay(1, "early")]));
  console.log("any", await Promise.any([fails("a"), delay(2, "any ok")]));
  try {
    await Promise.any([fails("p"), fails("q")]);
  } catch (e: any) {
    console.log("any failed:", e.name, e.message, e.errors.length, e.errors[1].message);
  }
  return "main done";
}
main().then((v) => console.log(v)).finally(() => console.log("finally"));
console.log("after main() call");
// interleaving of two async functions
async function ticker(name: string, n: number) {
  for (let i = 0; i < n; i++) {
    console.log(name, i);
    await undefined;
  }
}
ticker("A", 3);
ticker("B", 3);

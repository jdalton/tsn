// A function boxed in a dynamic value returns a Promise whose value is in the callee's representation; the caller sees another Promise type.
// The value is converted (through a dynamic value) when the representations differ, and the same Promise is kept when they match.
const boxed: unknown[] = [async (n: number) => `v${n}`, async (n: number) => n * 2, async (): Promise<unknown> => ({ k: 1 })];
async function main(): Promise<void> {
  const f0 = boxed[0] as (n: number) => Promise<string>;
  const s = await f0(3);
  console.log(s.length, s + "!");
  const f1 = boxed[1] as (n: number) => Promise<number>;
  console.log((await f1(4)) + 1);
  const f2 = boxed[2] as () => Promise<{ k: number }>;
  const o = await f2();
  console.log(o.k + 1);
  const f3 = boxed[0] as (n: number) => Promise<unknown>;
  console.log(await f3(5));
  const p = f0(6);
  p.then((x) => console.log("then", x.toUpperCase()));
  await p;
  console.log("done");
}
void main();

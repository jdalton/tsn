// A function stored in a dynamic value is called by the dynamic calling convention (hono's compose: the handler taken out of `[[Function, unknown], unknown][]`)
const hs: [[Function, unknown], unknown][] = [];
const add = (a: number, b: number) => a + b;
hs.push([[add, 1], 2]);
hs.push([[(s: string) => s + "!", 1], 2]);
hs.push([[(o: { n: number } | undefined, k?: string) => (o === undefined ? "none" : "n=" + o.n) + (k ?? ""), 0], 0]);
hs.push([[async (x: number) => x * 2, 0], 0]);
hs.push([[() => { throw new Error("boom"); }, 0], 0]);
const f = hs[0][0][0];
console.log(f(2, 3));
console.log(hs[1][0][0]("hi"));
console.log(hs[2][0][0](undefined), hs[2][0][0](undefined, "?"));
console.log(typeof f);
const cbs: Record<string, unknown> = { up: (s: string) => s.toUpperCase(), twice: (n: number) => [n, n] };
const up = cbs.up;
if (typeof up === "function") console.log(up("abc"));
const tw = cbs["twice"] as Function;
console.log(JSON.stringify(tw(4)));
async function main() {
  const r = await hs[3][0][0](21);
  console.log(r);
  try {
    hs[4][0][0]();
  } catch (e) {
    console.log("caught", (e as Error).message);
  }
}
main();

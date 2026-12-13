// A function declared inside a function is used before its declaration (hono's compose): function declarations are hoisted along with their value
type Mw = (ctx: { log: string[] }, next: () => Promise<void>) => Promise<void>;
const compose = (mws: Mw[]) => {
  return (ctx: { log: string[] }) => {
    let index = -1;
    return dispatch(0);
    async function dispatch(i: number): Promise<void> {
      if (i <= index) throw new Error("next() called multiple times");
      index = i;
      if (mws[i]) {
        const mw = mws[i];
        await mw(ctx, () => dispatch(i + 1));
      }
    }
  };
};
const run = compose([
  async (c, next) => { c.log.push("a1"); await next(); c.log.push("a2"); },
  async (c, next) => { c.log.push("b1"); await next(); c.log.push("b2"); },
]);
function outer(n: number): number {
  const base = 10;
  return twice(n) + helper();
  function twice(x: number): number { return x * 2 + base; }
  function helper(): number { return twice(1); }
}
async function main() {
  const ctx = { log: [] as string[] };
  await run(ctx);
  console.log(ctx.log.join(","));
  console.log(outer(5));
}
main();

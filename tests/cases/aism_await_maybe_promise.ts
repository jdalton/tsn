// await of `unknown | undefined | Promise<unknown | undefined>` (pi's json-request.ts onPayload hook): JS awaits any value
type Hook = (payload: unknown) => unknown | undefined | Promise<unknown | undefined>;
interface Opts { onPayload?: Hook; }
async function send(body: unknown, options: Opts | undefined): Promise<unknown> {
  let payload = body;
  const transformed = await options?.onPayload?.(payload);
  if (transformed !== undefined) payload = transformed;
  return payload;
}
type MaybeStr = string | undefined | Promise<string | undefined>;
async function f(x: MaybeStr): Promise<string> {
  const v = await x;
  return v ?? "none";
}
async function g(x: number | Promise<number> | undefined): Promise<number> {
  return (await x) ?? -1;
}
async function main() {
  console.log(JSON.stringify(await send({ a: 1 }, undefined)));
  console.log(JSON.stringify(await send({ a: 1 }, {})));
  console.log(JSON.stringify(await send({ a: 1 }, { onPayload: () => undefined })));
  console.log(JSON.stringify(await send({ a: 1 }, { onPayload: (p) => ({ wrapped: p }) })));
  console.log(JSON.stringify(await send({ a: 1 }, { onPayload: async (p) => [p, 2] })));
  console.log(JSON.stringify(await send({ a: 1 }, { onPayload: async () => undefined })));
  console.log(await f("s"), await f(undefined), await f(Promise.resolve("p")), await f(Promise.resolve(undefined)));
  console.log(await g(3), await g(Promise.resolve(4)), await g(undefined));
  let order: string[] = [];
  const p = (async () => { await f("x"); order.push("a"); })();
  order.push("b");
  await p;
  console.log(order.join(","));
}
main();

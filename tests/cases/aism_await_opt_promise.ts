// await of a possibly-absent Promise of any value (pi's json-request.ts: `await options.onResponse?.(…)` is
// `void | Promise<void> | undefined`; `await options.onPayload?.(payload, model)` in a generic function)
interface Model { id: string; provider: string }
interface ProviderRequestOptions<TModel extends Model> {
  apiKey?: string;
  onPayload?: (payload: unknown, model: TModel) => unknown | undefined | Promise<unknown | undefined>;
  onResponse?: (response: { status: number }, model: TModel) => void | Promise<void>;
}
async function post<TModel extends Model>(model: TModel, body: unknown, options: ProviderRequestOptions<TModel> | undefined): Promise<unknown> {
  if (!options?.apiKey) throw new Error(`No API key for provider: ${model.provider}`);
  let payload = body;
  const transformed = await options.onPayload?.(payload, model);
  if (transformed !== undefined) payload = transformed;
  await options.onResponse?.({ status: 200 }, model);
  return payload;
}
async function num(p?: Promise<number>): Promise<string> {
  const v = await p;
  return v === undefined ? "undefined" : String(v + 1);
}
async function str(p: Promise<string> | null): Promise<string> {
  const v = await p;
  return v === null ? "null" : v.toUpperCase();
}
async function main() {
  const m = { id: "x", provider: "p" };
  console.log(JSON.stringify(await post(m, { a: 1 }, { apiKey: "k" })));
  console.log(JSON.stringify(await post(m, { a: 1 }, { apiKey: "k", onPayload: async (p) => [p] })));
  console.log(JSON.stringify(await post(m, { a: 1 }, { apiKey: "k", onPayload: (p, mm) => mm.id, onResponse: async (r) => { console.log("resp", r.status); } })));
  try { await post(m, 1, { apiKey: "k", onResponse: () => Promise.reject(new Error("boom")) }); } catch (e) { console.log("caught", (e as Error).message); }
  console.log(await num(), await num(Promise.resolve(41)), await str(null), await str(Promise.resolve("ok")));
  const order: string[] = [];
  const t = (async () => { await num(); order.push("a"); })();
  order.push("b");
  await t;
  console.log(order.join(","));
}
main();

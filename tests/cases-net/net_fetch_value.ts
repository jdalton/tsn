// The global fetch used as a value, also through globalThis (pi's ai/src/api/json-request.ts `options.fetch ?? globalThis.fetch`).
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;
type FetchFunction = typeof globalThis.fetch;
interface Opts {
  fetch?: FetchFunction;
}
function pick(options: Opts): FetchFunction {
  return options.fetch ?? globalThis.fetch;
}
const f = pick({});
console.log(typeof f, typeof fetch);
let calls = 0;
const counted: FetchFunction = async (input, init) => {
  calls++;
  return f(input, init);
};
async function main(): Promise<void> {
  const r1 = await pick({})(base + "/echo?a=1", { method: "POST", body: "hi", headers: { "content-type": "text/plain" } });
  console.log(r1.status, r1.headers.get("content-type"), (await r1.text()).length > 0);
  const r2 = await pick({ fetch: counted })(new URL(base + "/echo?b=2"));
  console.log(r2.status, r2.ok, calls);
  const plain = fetch;
  const r3 = await plain(base + "/echo");
  console.log(r3.ok, r3.status);
}
main();

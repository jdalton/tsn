// Promise.all over items of different types (openai api-promise.ts withResponse: `const [data, response] = await
// Promise.all([this.parse(), this.asResponse()])`): the result is the tuple of the awaited types. A destructure of the await binds each
// name from its own item's value; other uses get the tuple; the first rejection wins; items settle in their own order.
class Resp {
  status: number;
  url: string;
  constructor(status: number, url: string) {
    this.status = status;
    this.url = url;
  }
}
interface Point { x: number; y: number }
function delay<T>(ms: number, v: T): Promise<T> {
  return new Promise((res) => setTimeout(() => res(v), ms));
}
async function parse(): Promise<Point> {
  await delay(5, 0);
  console.log("parsed");
  return { x: 1, y: 2 };
}
async function asResponse(): Promise<Resp> {
  console.log("response");
  return new Resp(200, "http://x/");
}
async function fail(): Promise<string> {
  await delay(20, 0);
  throw new Error("boom");
}
async function main(): Promise<void> {
  const [data, response] = await Promise.all([parse(), asResponse()]);
  console.log(data.x + data.y, response.status, response.url);
  const [n, s, b, r] = await Promise.all([delay(3, 7), delay(1, "seven"), true, asResponse()]);
  console.log(n * 2, s.length, b, r instanceof Resp);
  const t = await Promise.all([delay(2, 1.5), "two"]);
  console.log(t.length, t[0] + 1, t[1].toUpperCase());
  try {
    const [p, q] = await Promise.all([parse(), fail()]);
    console.log("unreachable", p.x, q);
  } catch (e) {
    console.log("caught", (e as Error).message);
  }
  const [, only] = await Promise.all([delay(1, 0), delay(1, "second")]);
  console.log(only);
  const all = Promise.all([delay(1, 3), delay(2, "x")]);
  all.then(([k, v]) => console.log("then", k, v));
  await all;
  console.log("end");
}
main();

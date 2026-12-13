// openai client.ts parseResponseWithTimeout: an async function declared to return Promise<any> returns a promise of a typed value
// (`return defaultParseResponse<Rsp>(client, props)`): the returned promise is adopted (two extra ticks, as in Node) and its value
// changes representation on the way.
type Item = { id: string; n: number };
async function parseItem(body: string): Promise<Item> {
  return JSON.parse(body) as Item;
}
async function parseAny(body: string): Promise<any> {
  if (body === "") {
    return undefined;
  }
  return parseItem(body);
}
async function parseUnknown(body: string): Promise<unknown> {
  return parseItem(body);
}
async function parseNumbers(): Promise<any> {
  return Promise.resolve([1, 2, 3]);
}
async function failing(): Promise<any> {
  return parseItem("{broken");
}
async function main(): Promise<void> {
  void Promise.resolve().then(() => console.log("t1")).then(() => console.log("t2")).then(() => console.log("t3")).then(() => console.log("t4"));
  const a = await parseAny('{"id":"x","n":2}');
  console.log("any", a.id, a.n, JSON.stringify(a));
  const u = (await parseUnknown('{"id":"y","n":3}')) as Item;
  console.log("unknown", u.id, u.n);
  console.log("empty", await parseAny(""));
  const ns = await parseNumbers();
  console.log("numbers", ns.length, ns[1]);
  try {
    await failing();
  } catch (e) {
    console.log("failed", e instanceof SyntaxError);
  }
}
main();

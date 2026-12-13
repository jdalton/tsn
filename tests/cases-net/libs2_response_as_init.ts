// Uses a Response as a ResponseInit to build a new one (hono's HEAD: `new Response(null, await this.#dispatch(…))`).
async function dispatch(): Promise<Response> {
  return new Response("body", { status: 201, statusText: "Made", headers: { "x-a": "1" } });
}
async function main() {
  const res = await dispatch();
  const head = new Response(null, res);
  console.log(head.status, head.statusText, head.headers.get("x-a"), head.body === null);
  const copy = new Response(res.body, res);
  console.log(copy.status, await copy.text());
  const init: ResponseInit = res;
  console.log(init.status, init.statusText);
}
main();

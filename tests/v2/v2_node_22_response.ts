// Response over in-memory bodies (string, bytes, null): status / ok / headers / content-type, text / json / bytes / arrayBuffer,
// bodyUsed and the second read, clone, Response.json, status validation; typeof of fetch and the web stream classes.
async function main(): Promise<void> {
  const r = new Response("hi there", { status: 201, statusText: "Created", headers: { "X-A": "1" } });
  console.log(r.status, r.statusText, r.ok, r.headers.get("x-a"), r.headers.get("content-type"), r.bodyUsed, r.type, r.url === "");
  const c = r.clone();
  console.log(await r.text(), r.bodyUsed);
  try {
    await r.text();
  } catch (e) {
    console.log((e as Error).name, (e as Error).message);
  }
  console.log(Array.from(await c.bytes()).length);
  const j = Response.json({ a: [1, 2] }, { status: 404 });
  console.log(j.status, j.ok, j.headers.get("content-type"), JSON.stringify(await j.json()));
  const e = new Response(null, { status: 204 });
  console.log(e.body, e.bodyUsed, JSON.stringify(await e.text()), e.bodyUsed);
  const b = new Response(new Uint8Array([104, 105]));
  console.log(b.headers.get("content-type"), (await b.arrayBuffer()).byteLength);
  for (const bad of [() => new Response("x", { status: 99 }), () => new Response("x", { status: 204 })]) {
    try {
      bad();
    } catch (err) {
      console.log((err as Error).name, (err as Error).message);
    }
  }
  console.log(typeof fetch, typeof Request, typeof ReadableStream, typeof WritableStream, typeof TransformStream);
  console.log(r instanceof Response, ({}) instanceof ReadableStream);
}
main();

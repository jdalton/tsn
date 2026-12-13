// Making your own Response (as often done for test stubs and caches): several bodies, options, errors, reading the body, streaming, clone, Response.error / redirect.
function attempt(label: string, f: () => void): void {
  try {
    f();
    console.log(label, "ok");
  } catch (e) {
    console.log(label, (e as Error).name, (e as Error).message);
  }
}

async function main(): Promise<void> {
  const r = new Response("hé 你好");
  console.log(r.status, r.ok, r.statusText === "", r.type, r.url === "", r.redirected, r.headers.get("content-type"), r.bodyUsed);
  console.log(await r.text(), r.bodyUsed);

  const r2 = new Response('{"a":1,"b":[true,null]}', { status: 201, statusText: "Created", headers: { "Content-Type": "application/json", "X-Id": "7" } });
  console.log(r2.status, r2.statusText, r2.ok, r2.headers.get("content-type"), r2.headers.get("x-id"));
  const j = (await r2.json()) as { a: number; b: (boolean | null)[] };
  console.log(j.a, j.b.length);

  const r3 = new Response(new Uint8Array([104, 105]), { status: 404 });
  console.log(r3.ok, r3.headers.get("content-type"), await r3.text());

  const r4 = new Response(null, { status: 204 });
  console.log(r4.status, r4.body === null, await r4.text() === "");
  const r5 = new Response();
  console.log(r5.status, r5.body === null);

  // Streaming a self-made body: given as one whole chunk.
  const r6 = new Response("abc");
  const reader = r6.body!.getReader();
  const first = await reader.read();
  console.log(first.done, first.value !== undefined ? first.value.length : -1);
  const second = await reader.read();
  console.log(second.done, second.value === undefined);
  const empty = new Response("").body!.getReader();
  console.log((await empty.read()).done);

  // After clone, the two copies are read independently.
  const r7 = new Response("twice", { headers: [["x-a", "1"]] });
  const c7 = r7.clone();
  console.log(await r7.text(), await c7.text(), c7.headers.get("x-a"), r7.bodyUsed, c7.bodyUsed);
  attempt("clone used", () => r7.clone());
  try {
    await r7.text();
  } catch (e) {
    console.log("read twice", (e as Error).message);
  }

  const bytes = await new Response("xyz").arrayBuffer();
  console.log(bytes.byteLength);

  attempt("status 199", () => new Response("x", { status: 199 }));
  attempt("status 600", () => new Response("x", { status: 600 }));
  attempt("204 with body", () => new Response("x", { status: 204 }));
  attempt("bad statusText", () => new Response("x", { statusText: "a\nb" }));
  attempt("bad header", () => new Response("x", { headers: { "bad name": "1" } }));

  // Response.json: the data is output as JSON according to its type.
  interface Payload {
    id: number;
    tags: string[];
    nested: { ok: boolean; note?: string };
  }
  const payload: Payload = { id: 7, tags: ["a", "b"], nested: { ok: true } };
  const rj = Response.json(payload, { status: 201, headers: { "X-Req": "1" } });
  console.log(rj.status, rj.headers.get("content-type"), rj.headers.get("x-req"), await rj.text());
  const back = (await Response.json([1, "two", null]).json()) as unknown[];
  console.log(back.length, JSON.stringify(back));
  console.log(Response.json({ a: 1 }, { headers: { "content-type": "text/x" } }).headers.get("content-type"));
  attempt("json undefined", () => Response.json(undefined));
  attempt("json 204", () => Response.json({ a: 1 }, { status: 204 }));

  const e = Response.error();
  console.log(e.type, e.status, e.ok, e.body === null);
  const rd = Response.redirect("http://example.com/a?b=1", 301);
  console.log(rd.status, rd.headers.get("location"), rd.ok);
  console.log(Response.redirect("http://example.com").headers.get("location"), Response.redirect("http://example.com").status);
  attempt("redirect 200", () => Response.redirect("http://example.com", 200 as 301));
  attempt("redirect relative", () => Response.redirect("/x"));
}

main();

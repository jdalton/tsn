export {};
// Blob / File / FormData, Response and Request over every body kind (no network)
const log = (...a: unknown[]) => console.log(...a);
const err = (e: unknown) => log((e as Error).name + ":", (e as Error).message);

async function blobs() {
  const b = new Blob(["héllo ", new Uint8Array([119, 111]), new Blob(["rld"])], { type: "Text/Plain" });
  log(b.size, b.type, await b.text(), Object.prototype.toString.call(b), b instanceof Blob);
  const s = b.slice(1, -2, "x/y");
  log(s.size, s.type, await s.text());
  log(new Uint8Array(await b.slice(0, 3).arrayBuffer()), await b.slice(-3).bytes());
  const parts: number[] = [];
  for await (const c of b.stream() as any) parts.push((c as Uint8Array).length);
  log("stream", parts);
  try { new Blob("abc" as any); } catch (e) { log((e as any).code, (e as Error).message); }
  log(new Blob([], { type: "aé" }).type === "", new Blob([1, true] as any).size);
  const f = new File(["abc"], "a.txt", { type: "text/plain", lastModified: 42 });
  log(f.name, f.size, f.type, f.lastModified, f instanceof Blob, Object.prototype.toString.call(f));
  try { new (File as any)(["x"]); } catch (e) { log((e as any).code, (e as Error).message); }
}

async function forms() {
  const fd = new FormData();
  fd.append("a", "1");
  fd.append("b", new Blob(["xyz"], { type: "text/x" }));
  fd.append("a", "2");
  fd.append("c", new File(["q"], "q.txt"), "renamed.txt");
  log(fd.get("a"), fd.getAll("a"), fd.has("b"), fd.has("z"), fd.get("z"));
  const b = fd.get("b") as File;
  log(b.name, b.type, b.size, (fd.get("c") as File).name);
  fd.set("a", "3");
  log([...fd.keys()], [...fd.values()].map((v) => (typeof v === "string" ? v : "file:" + v.name)));
  fd.delete("b");
  for (const [k, v] of fd) log(k, typeof v === "string" ? v : v.name);
  fd.forEach((v, k) => log("each", k, typeof v));
  try { (fd as any).append("x"); } catch (e) { err(e); }
  try { (fd as any).append("x", "y", "z"); } catch (e) { err(e); }
}

async function responses() {
  const r = new Response("hi there", { status: 201, statusText: "Made", headers: { "X-A": "1" } });
  log(r.status, r.statusText, r.ok, r.type, r.url, r.redirected, r.bodyUsed, [...r.headers]);
  log(await r.text(), r.bodyUsed);
  try { await r.text(); } catch (e) { err(e); }
  const j = Response.json({ a: [1, 2] }, { status: 202 });
  log(j.headers.get("content-type"), await j.json());
  log(Response.json(1, { headers: { "content-type": "x/y" } }).headers.get("content-type"));
  const e = Response.error();
  log(e.type, e.status, e.ok, e.body);
  const rd = Response.redirect("http://example.com/a b", 301);
  log(rd.status, rd.headers.get("location"), rd.body);
  try { Response.redirect("http://x", 200); } catch (e) { err(e); }
  try { Response.redirect("nope"); } catch (e) { err(e); log(((e as any).cause as Error).message); }
  try { new Response("x", { status: 204 }); } catch (e) { err(e); }
  try { new Response(null, { status: 99 }); } catch (e) { err(e); }
  const bytes = new Response(new Uint8Array([1, 2, 3]));
  log(bytes.headers.get("content-type"), await bytes.bytes());
  const ab = new Response(new Uint8Array([4, 5]).buffer);
  log(new Uint8Array(await ab.arrayBuffer()));
  const usp = new Response(new URLSearchParams({ q: "a b", r: "é" }));
  log(usp.headers.get("content-type"), await usp.text());
  const bl = new Response(new Blob(["blob!"], { type: "text/b" }));
  log(bl.headers.get("content-type"), await bl.text());
  const bb = await new Response("zz", { headers: { "content-type": "text/zz" } }).blob();
  log(bb.size, bb.type);
  // a stream body read chunk by chunk
  const st = new Response(new ReadableStream({
    start(c) {
      c.enqueue(new TextEncoder().encode("data: 1\n\n"));
      c.enqueue(new TextEncoder().encode("data: 2\n\n"));
      c.close();
    },
  }));
  const reader = st.body!.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    log("chunk", JSON.stringify(new TextDecoder().decode(value)));
  }
  log(st.bodyUsed);
  // body stream of an in-memory body
  const m = new Response("abc");
  log(m.body instanceof ReadableStream, m.bodyUsed);
  for await (const c of m.body as any) log("mem chunk", c);
  log(m.bodyUsed);
  try { await m.text(); } catch (e) { err(e); }
  // clone
  const o = new Response("twice");
  const c = o.clone();
  log(await o.text(), await c.text());
  const so = new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array([65, 66])); c.close(); } }));
  const sc = so.clone();
  log(await so.text(), await sc.text());
  try { o.clone(); } catch (e) { err(e); }
  // form data round trip
  const fd = new FormData();
  fd.append("name", "v a");
  fd.append("file", new File(["contents"], "f.txt", { type: "text/plain" }));
  const fr = new Response(fd);
  const ct = fr.headers.get("content-type")!;
  log(ct.startsWith("multipart/form-data; boundary=----formdata-undici-0"));
  const back = await fr.formData();
  log(back.get("name"), (back.get("file") as File).name, await (back.get("file") as File).text());
  const ue = await new Response("a=1&b=x+y&a=%C3%A9", { headers: { "content-type": "application/x-www-form-urlencoded" } }).formData();
  log(ue.getAll("a"), ue.get("b"));
  try { await new Response("x").formData(); } catch (e) { err(e); }
  const bad = new ReadableStream();
  bad.getReader();
  try { new Response(bad); } catch (e) { err(e); }
}

async function requests() {
  const r = new Request("http://example.com/p?q=1#h", { method: "post", body: "payload", headers: [["x-y", "z"]] });
  log(r.method, r.url, r.headers.get("content-type"), r.headers.get("x-y"), r.bodyUsed, r.redirect, r.mode, r.credentials, r.cache);
  log(r.signal instanceof AbortSignal, r.signal.aborted, r.destination, r.referrer, r.keepalive, (r as any).duplex);
  const c = r.clone();
  log(await r.text(), await c.text(), r.bodyUsed);
  const p = new Request("http://example.com/", { method: "PATCH", body: "x" });
  log(p.method);
  const q = new Request(p, { headers: { a: "b" } });
  log(q.method, q.url, [...q.headers], p.bodyUsed, await q.text());
  try { new Request("http://example.com", { method: "GET", body: "x" }); } catch (e) { err(e); }
  try { new Request("nope"); } catch (e) { err(e); log(((e as any).cause as any).code); }
  try { new Request("http://u:p@example.com"); } catch (e) { err(e); }
  try { new Request("http://x", { method: "bad method" }); } catch (e) { err(e); }
  try { new Request("http://x", { method: "CONNECT" }); } catch (e) { err(e); }
  try { new Request("http://x", { redirect: "nope" as any }); } catch (e) { err(e); }
  const ac = new AbortController();
  const s = new Request("http://x", { signal: ac.signal });
  ac.abort("why");
  log(s.signal.aborted, s.signal.reason);
  const sb = new Request("http://x", { method: "POST", body: new ReadableStream(), duplex: "half" } as any);
  log(sb.body instanceof ReadableStream);
  try { new Request("http://x", { method: "POST", body: new ReadableStream() }); } catch (e) { err(e); }
  try { await fetch("nope"); } catch (e) { err(e); }
  try { await fetch("http://x", { method: "GET", body: "b" }); } catch (e) { err(e); }
  const pre = new AbortController();
  pre.abort();
  try { await fetch("http://x", { signal: pre.signal }); } catch (e) { err(e); }
}

async function main() {
  await blobs();
  await forms();
  await responses();
  await requests();
}
main();

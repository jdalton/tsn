// Invalid address, method, request headers, or a GET with a body: all are rejections of the Promise returned by fetch, not immediate throws.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function attempt(label: string, p: Promise<Response>): Promise<void> {
  try {
    const res = await p;
    console.log(label, "ok?", res.status);
  } catch (e) {
    if (!(e instanceof Error)) {
      console.log(label, "not an error");
      return;
    }
    const cause = e.cause;
    const c = cause instanceof Error ? " / cause " + cause.name + ": " + cause.message + " " + ((cause as NodeJS.ErrnoException).code ?? "") : "";
    console.log(label, e instanceof TypeError, e.name + ": " + e.message + c);
  }
}

async function main(): Promise<void> {
  await attempt("not a url", fetch("not a url"));
  await attempt("relative", fetch("/relative/path"));
  await attempt("empty", fetch(""));
  await attempt("no host", fetch("http://"));
  await attempt("bad port", fetch("http://127.0.0.1:99999/"));
  await attempt("credentials", fetch("http://user:pass@127.0.0.1/x"));
  await attempt("bad method", fetch(base + "/echo", { method: "GE T" }));
  await attempt("empty method", fetch(base + "/echo", { method: "" }));
  await attempt("forbidden method", fetch(base + "/echo", { method: "TRACE" }));
  await attempt("forbidden method 2", fetch(base + "/echo", { method: "connect" }));
  await attempt("get with body", fetch(base + "/echo", { method: "GET", body: "x" }));
  await attempt("head with body", fetch(base + "/echo", { method: "HEAD", body: "x" }));
  await attempt("default method with body", fetch(base + "/echo", { body: "x" }));
  await attempt("bad header name", fetch(base + "/echo", { headers: { "bad name": "x" } }));
  await attempt("bad header value", fetch(base + "/echo", { headers: { "x-a": "line1\nline2" } }));
  await attempt("non-latin1 header", fetch(base + "/echo", { headers: { "x-a": "中文" } }));
  // The call itself does not throw: the errors are all in the Promise.
  let threw = false;
  let p: Promise<Response> | null = null;
  try {
    p = fetch("::::");
  } catch (e) {
    threw = true;
  }
  console.log("threw synchronously:", threw);
  if (p !== null) await attempt("later", p);
  // Custom method names are sent as-is; these common ones are case-insensitive.
  for (const m of ["get", "Post", "pUt", "delete", "options", "PATCH", "PROPFIND"]) {
    const res = await fetch(base + "/echo", { method: m });
    const echo = (await res.json()) as { method: string };
    console.log(m, "->", echo.method);
  }
}

main();

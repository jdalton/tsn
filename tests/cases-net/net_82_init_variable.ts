// The options object stored in a variable first (one explicitly typed RequestInit, one inferred), several ways to write headers, and the request body is bytes.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

interface Echo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string;
}

async function show(label: string, p: Promise<Response>): Promise<void> {
  try {
    const res = await p;
    const e = (await res.json()) as Echo;
    const hs = Object.keys(e.headers)
      .filter((k) => k.startsWith("x-") || k === "content-type" || k === "authorization")
      .map((k) => k + "=" + e.headers[k]);
    console.log(label, e.method, e.url, hs.join(" "), JSON.stringify(e.body));
  } catch (err) {
    console.log(label, "failed", (err as Error).name, (err as Error).message);
  }
}

function buildInit(token: string, body: string | undefined): RequestInit {
  const init: RequestInit = { method: body === undefined ? "GET" : "POST", headers: { Authorization: "Bearer " + token, "X-Kind": "built" } };
  if (body !== undefined) init.body = body;
  return init;
}

async function main(): Promise<void> {
  // An inferred type.
  const plain = { method: "POST", headers: { "Content-Type": "application/json", "X-A": "1" }, body: '{"k":1}' };
  await show("inferred", fetch(base + "/echo", plain));
  const onlyMethod = { method: "DELETE" };
  await show("method only", fetch(base + "/echo?d=1", onlyMethod));

  // Explicitly written RequestInit.
  const typed: RequestInit = { method: "PUT", headers: [["X-Pair", "p"], ["X-Pair", "q"]], body: "typed" };
  await show("typed pairs", fetch(base + "/echo", typed));
  const h = new Headers({ "X-From-Headers": "yes" });
  const withHeaders: RequestInit = { headers: h };
  await show("typed Headers", fetch(base + "/echo", withHeaders));
  const rec: Record<string, string> = {};
  rec["X-Rec"] = "r";
  rec["Authorization"] = "Bearer z";
  const withRec: RequestInit = { method: "POST", headers: rec, body: new TextEncoder().encode("bytes 字节") };
  await show("typed record + bytes", fetch(base + "/echo", withRec));
  const ident = { Accept: "text/plain", Authorization: "Bearer i" };
  await show("typed ident obj", fetch(base + "/echo", { headers: ident } as RequestInit));
  await show("built get", fetch(base + "/echo", buildInit("t1", undefined)));
  await show("built post", fetch(base + "/echo", buildInit("t2", "data")));
  // Options modified and then used.
  const again = buildInit("t3", undefined);
  again.method = "PATCH";
  again.headers = { "X-Changed": "1" };
  await show("mutated", fetch(base + "/echo", again));
  // With a signal.
  const ctrl = new AbortController();
  const sig: RequestInit = { signal: ctrl.signal };
  ctrl.abort(new Error("stop"));
  await show("aborted", fetch(base + "/echo", sig));
  // The shape of errors.
  const bad: RequestInit = { method: "GET", body: "x" };
  await show("get body", fetch(base + "/echo", bad));
  const badHeaders: RequestInit = { headers: [["only-name"]] as unknown as [string, string][] };
  await show("bad pairs", fetch(base + "/echo", badHeaders));
  // ArrayBuffer request body.
  const ab = new Uint8Array([65, 66, 67]).buffer;
  await show("arraybuffer", fetch(base + "/echo", { method: "POST", body: ab } as RequestInit));
}

main();

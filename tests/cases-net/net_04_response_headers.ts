// Response headers: get / has are case-insensitive, duplicate headers are merged, set-cookie is handled specially, and iteration is sorted by name.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

async function main(): Promise<void> {
  const res = await fetch(base + "/headers");
  const h = res.headers;
  console.log("get", h.get("x-mixed-case"), "|", h.get("X-MIXED-CASE"), "|", h.get("X-Mixed-Case"));
  console.log("has", h.has("x-multi"), h.has("X-Multi"), h.has("x-nope"));
  console.log("multi", h.get("x-multi"));
  console.log("empty", JSON.stringify(h.get("x-empty")));
  console.log("latin1", h.get("x-latin1"), h.get("x-latin1")!.length);
  console.log("content-type", h.get("content-type"));
  console.log("set-cookie", h.get("set-cookie"));
  console.log("getSetCookie", JSON.stringify(h.getSetCookie()));

  // Iteration: date differs every time, so it is skipped.
  console.log("-- forEach");
  h.forEach((value, key) => {
    if (key !== "date") console.log(key + " = " + value);
  });
  console.log("-- for of");
  for (const [key, value] of h) {
    if (key !== "date") console.log(key + " => " + value);
  }
  console.log("-- keys");
  const keys: string[] = [];
  for (const k of h.keys()) keys.push(k);
  console.log(keys.join(","));
  console.log("-- values");
  let n = 0;
  for (const v of h.values()) n += v.length > 0 ? 1 : 0;
  console.log(n > 5);
  console.log("-- entries");
  const pairs: string[] = [];
  for (const [k, v] of h.entries()) {
    if (k.startsWith("x-")) pairs.push(k + ":" + v);
  }
  console.log(pairs.join(" ; "));
  console.log(await res.text());
}

main();

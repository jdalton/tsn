// The Headers global (undici): init forms, case-insensitive names, joined values, set / delete, set-cookie, sorted live iteration,
// forEach, validation errors.
const h = new Headers({ "Content-Type": "text/plain", "X-B": " 2 " });
h.append("x-a", "1");
h.append("X-A", "0");
h.append("set-cookie", "a=1");
h.append("Set-Cookie", "b=2");
console.log(h.get("x-a"), h.get("CONTENT-TYPE"), h.get("x-b"), h.get("nope"), h.has("X-B"), h.has("y"));
console.log(JSON.stringify([...h]));
console.log(JSON.stringify(h.getSetCookie()), [...h.keys()].join(","));
h.set("x-a", "9");
h.delete("content-type");
console.log(JSON.stringify([...h.entries()]), [...h.values()].join("|"));
const it = h.keys();
console.log(it.next().value);
h.append("a", "first");
console.log([...it].join(","));
const ctx = { tag: "ctx" };
h.forEach(function (this: unknown, v: string, k: string, p: Headers) {
  console.log("each", k, v, p === h, this === ctx);
}, ctx);
const copy = new Headers(h);
copy.set("a", "copy");
console.log(h.get("a"), copy.get("a"), new Headers([["k", "v"], ["K", "w"]]).get("k"));
console.log(h instanceof Headers, JSON.stringify(h), Object.keys(h).length);
for (const bad of [() => h.append("bad name", "x"), () => h.get("éĀ"), () => new Headers([["a", "b", "c"]] as any), () => h.set("a", "x\ny")]) {
  try {
    bad();
  } catch (e) {
    console.log((e as Error).name, (e as Error).message);
  }
}

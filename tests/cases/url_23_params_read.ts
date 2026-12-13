// Tests reading URLSearchParams: get returns the first, getAll returns all, has checks presence; absent is null.
const params = new URLSearchParams("tag=red&tag=blue&size=10&empty=&flag&tag=green");

console.log(params.get("tag"), params.get("size"), params.get("missing"));
console.log("[" + params.get("empty") + "]", "[" + params.get("flag") + "]");
console.log(params.getAll("tag").join("|"), params.getAll("tag").length);
console.log(params.getAll("missing").length, params.getAll("size").join("|"));
console.log(params.has("tag"), params.has("flag"), params.has("empty"), params.has("missing"), params.has("TAG"));
console.log(params.size);

// Read numbers with defaults and ranges.
function intParam(p: URLSearchParams, name: string, fallback: number, max: number): number {
  const raw = p.get(name);
  if (raw === null || raw === "") return fallback;
  const n = Number(raw);
  if (Number.isNaN(n)) return fallback;
  return n > max ? max : Math.floor(n);
}
console.log(intParam(params, "size", 20, 100), intParam(params, "page", 1, 100), intParam(params, "empty", 7, 100), intParam(params, "tag", 3, 100));
console.log(intParam(new URLSearchParams("size=5000"), "size", 20, 100), intParam(new URLSearchParams("size=2.9"), "size", 20, 100));

// Read boolean flags: present and not "0" or "false" counts as on.
function flag(p: URLSearchParams, name: string): boolean {
  const raw = p.get(name);
  return raw !== null && raw !== "0" && raw !== "false";
}
const opts = new URLSearchParams("debug&verbose=1&color=false&cache=0");
console.log(flag(opts, "debug"), flag(opts, "verbose"), flag(opts, "color"), flag(opts, "cache"), flag(opts, "nothing"));

// The leading ? may or may not be present.
console.log(new URLSearchParams("?a=1").get("a"), new URLSearchParams("a=1").get("a"), new URLSearchParams("??a=1").get("?a"));

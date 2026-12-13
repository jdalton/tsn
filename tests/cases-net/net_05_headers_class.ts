// The Headers class itself: add/delete/query/modify, merging, sorting, and invalid names and values.
function dump(label: string, h: Headers): void {
  const parts: string[] = [];
  for (const [k, v] of h) parts.push(k + "=" + v);
  console.log(label + ": " + parts.join(" | "));
}

function tryIt(label: string, f: () => void): void {
  try {
    f();
    console.log(label, "ok");
  } catch (e) {
    console.log(label, "threw", e instanceof TypeError, (e as Error).message);
  }
}

const h = new Headers();
h.append("Content-Type", "text/html");
h.append("X-B", "2");
h.append("x-a", "1");
h.append("X-B", "3");
dump("append", h);
console.log(h.get("x-b"), h.get("X-A"), h.get("nope"), h.has("CONTENT-TYPE"), h.has("nope"));
h.set("x-b", "replaced");
dump("set", h);
h.set("x-new", "n");
dump("set new", h);
h.delete("X-A");
dump("delete", h);
h.delete("not-there");
dump("delete missing", h);

h.append("Set-Cookie", "a=1");
h.append("Set-Cookie", "b=2");
dump("cookies", h);
console.log(h.get("set-cookie"), JSON.stringify(h.getSetCookie()));

// Whitespace at both ends of the value is removed, the middle is kept.
h.set("x-space", "  a  b \t");
console.log(JSON.stringify(h.get("x-space")));

// Constructing from an object, from an array, from another Headers.
const fromRecord = new Headers({ "X-One": "1", accept: "*/*", "X-Two": "2" });
dump("record", fromRecord);
const fromPairs = new Headers([
  ["b", "2"],
  ["a", "1"],
  ["b", "3"],
]);
dump("pairs", fromPairs);
const copy = new Headers(fromPairs);
copy.append("c", "4");
dump("copy", copy);
dump("original", fromPairs);

const keys: string[] = [];
for (const k of copy.keys()) keys.push(k);
const values: string[] = [];
for (const v of copy.values()) values.push(v);
console.log(keys.join(","), values.join(","));
let count = 0;
copy.forEach((value, key, parent) => {
  count++;
  console.log(key, value, parent === copy);
});
console.log(count);
console.log(JSON.stringify([...copy]));
console.log(JSON.stringify(Array.from(copy.entries())));

// Invalid names and values.
tryIt("bad name", () => h.append("bad name", "x"));
tryIt("empty name", () => h.append("", "x"));
tryIt("bad value", () => h.append("x", "a\nb"));
tryIt("nul value", () => h.set("x", "a\u0000b"));
tryIt("get bad", () => h.get("bad name"));
tryIt("has bad", () => h.has("a b"));
tryIt("delete bad", () => h.delete("a:b"));
tryIt("set bad", () => h.set("a(b", "x"));
tryIt("non-latin1 value", () => h.set("x", "中文"));
tryIt("non-latin1 name", () => h.set("名字", "x"));
tryIt("ok chars", () => h.set("x-ok!#$%&'*+-.^_`|~", "fine"));

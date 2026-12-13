// Tests the linkage between url.searchParams and url.search: changing one immediately updates the other; searchParams is always the same object.
const u = new URL("https://example.com/list?page=1&sort=asc#top");
const params = u.searchParams;
console.log(params === u.searchParams, params.get("page"), params.get("sort"));

// Change searchParams -> search and href change.
params.set("page", "2");
console.log(u.search, "|", u.href);
params.append("tag", "a b");
params.append("tag", "c&d");
console.log(u.search);
params.delete("sort");
console.log(u.href);
params.sort();
console.log(u.search);

// Change search -> searchParams changes.
u.search = "?x=1&y=2";
console.log(params.get("x"), params.get("y"), params.has("page"), params.size);
u.search = "";
console.log(params.size, "[" + params.toString() + "]", u.href);

// After deleting everything, the question mark is gone too.
params.append("only", "1");
console.log(u.href);
params.delete("only");
console.log(u.href, "[" + u.search + "]");

// A query written back through searchParams uses form encoding (spaces become +), while writing search directly does not.
u.search = "?q=a b&r=c'd";
console.log(u.search);
params.set("z", "1");
console.log(u.search);

// A standalone URLSearchParams is not linked to any URL.
const loose = new URLSearchParams(u.search);
loose.set("q", "changed");
console.log(u.searchParams.get("q"), loose.get("q"));

// The fragment is unaffected.
u.hash = "keep";
params.set("w", "2");
console.log(u.hash, u.href.endsWith("#keep"));

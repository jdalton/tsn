// Tests URLSearchParams.sort: sort by name, keeping the original order of same-named entries; used to normalize a query into a cache key.
const p = new URLSearchParams("z=1&a=3&m=2&a=1&z=0&a=2&B=9&b=8&10=x&9=y");
p.sort();
console.log(p.toString());
console.log(p.getAll("a").join(","), p.getAll("z").join(","));

// Uppercase comes before lowercase, and digits compare by character.
const q = new URLSearchParams("b=1&B=2&a=3&A=4&_=5&1=6&01=7&é=8&aa=9&=10");
q.sort();
const names: string[] = [];
for (const [k] of q) names.push(k === "" ? "(空)" : k);
console.log(names.join(" "));

// Empty and single-item cases.
const empty = new URLSearchParams();
empty.sort();
console.log("[" + empty.toString() + "]");
const one = new URLSearchParams("only=1");
one.sort();
console.log(one.toString());

// Two queries with different orders are identical after normalization.
function cacheKey(address: string): string {
  const u = new URL(address);
  u.searchParams.sort();
  u.hash = "";
  return u.href;
}
const k1 = cacheKey("https://api.example.com/items?page=2&sort=name&filter=new#top");
const k2 = cacheKey("https://api.example.com/items?filter=new&sort=name&page=2");
const k3 = cacheKey("https://api.example.com/items?filter=old&sort=name&page=2");
console.log(k1);
console.log(k1 === k2, k1 === k3);

// The sort is stable: the order of values is unchanged.
const r = new URLSearchParams();
for (let i = 0; i < 12; i++) r.append(i % 3 === 0 ? "c" : i % 3 === 1 ? "a" : "b", String(i));
r.sort();
console.log(r.toString());

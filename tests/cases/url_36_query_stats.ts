// Tests counting query parameters in access logs: how many times each parameter appears, search term frequency, and the average number of parameters per request.
const requests = [
  "/search?q=red+shoes&page=1",
  "/search?q=blue+shoes&page=2&sort=price",
  "/search?q=red+hat",
  "/item?id=42",
  "/search?q=RED+shoes&sort=price&sort=name",
  "/item?id=7&ref=home&id=8",
  "/home",
  "/search?q=&page=1",
  "/search?q=%E7%BA%A2+%E9%9E%8B",
];
const site = "http://shop.example";

const paramCount = new Map<string, number>();
const words = new Map<string, number>();
let totalParams = 0;
let withQuery = 0;
for (const r of requests) {
  const u = new URL(r, site);
  if (u.search !== "") withQuery++;
  totalParams += u.searchParams.size;
  for (const name of u.searchParams.keys()) paramCount.set(name, (paramCount.get(name) ?? 0) + 1);
  const q = u.searchParams.get("q");
  if (q !== null) {
    for (const w of q.toLowerCase().split(" ")) {
      if (w !== "") words.set(w, (words.get(w) ?? 0) + 1);
    }
  }
}

const names = [...paramCount.keys()].sort();
for (const n of names) console.log("参数", n, paramCount.get(n));
const ws = [...words.keys()].sort();
for (const w of ws) console.log("词", w, words.get(w));
console.log("请求", requests.length, "带查询的", withQuery, "参数总数", totalParams);
console.log("平均", (totalParams / requests.length).toFixed(2));

// Group by path.
const byPath = new Map<string, number>();
for (const r of requests) {
  const p = new URL(r, site).pathname;
  byPath.set(p, (byPath.get(p) ?? 0) + 1);
}
for (const [p, n] of byPath) console.log(p, n);

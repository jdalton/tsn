// Tests link deduplication: a crawler resolves fetched links against the page URL, normalizes them (drop fragment, drop tracking parameters, sort parameters), then deduplicates.
const TRACKING = ["utm_source", "utm_medium", "utm_campaign", "fbclid", "ref"];

function normalize(link: string, page: string): string | null {
  const u = URL.parse(link, page);
  if (u === null) return null;
  if (u.protocol !== "http:" && u.protocol !== "https:") return null;
  u.hash = "";
  for (const name of TRACKING) u.searchParams.delete(name);
  u.searchParams.sort();
  if (u.pathname.length > 1 && u.pathname.endsWith("/")) u.pathname = u.pathname.slice(0, u.pathname.length - 1);
  return u.href;
}

const page = "https://Blog.Example.com/posts/2024/hello-world?utm_source=feed";
const found = [
  "/about",
  "/about/",
  "/about#team",
  "../2023/",
  "https://blog.example.com/posts/2023",
  "HTTPS://BLOG.EXAMPLE.COM:443/posts/2023/?ref=sidebar",
  "?page=2&utm_medium=email",
  "?utm_campaign=x&page=2",
  "mailto:author@example.com",
  "javascript:void(0)",
  "//cdn.example.com/a.js?v=3&b=1",
  "//cdn.example.com/a.js?b=1&v=3#x",
  "http://[bad",
  "tag/网络/",
  "tag/%E7%BD%91%E7%BB%9C",
];

const seen = new Set<string>();
const order: string[] = [];
let skipped = 0;
for (const link of found) {
  const n = normalize(link, page);
  if (n === null) {
    skipped++;
    continue;
  }
  if (!seen.has(n)) {
    seen.add(n);
    order.push(n);
  }
}
for (const n of order) console.log(n);
console.log("共", found.length, "条，去重后", order.length, "条，跳过", skipped, "条");

// Internal vs. external.
const site = new URL(page).host;
let internal = 0;
for (const n of order) if (new URL(n).host === site) internal++;
console.log("站内", internal, "站外", order.length - internal);

// Tests generating pagination links: change the page parameter on the current address, carrying the other parameters unchanged; compute previous, next, and the page list.
function pageUrl(current: URL, page: number): string {
  const u = new URL(current.href);
  if (page <= 1) u.searchParams.delete("page");
  else u.searchParams.set("page", String(page));
  return u.pathname + u.search;
}

function currentPage(u: URL): number {
  const raw = u.searchParams.get("page");
  if (raw === null) return 1;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

function pager(address: string, totalPages: number): void {
  const u = new URL(address);
  const page = currentPage(u);
  console.log("当前", page, "/", totalPages, u.pathname);
  if (page > 1) console.log("  上一页", pageUrl(u, page - 1));
  if (page < totalPages) console.log("  下一页", pageUrl(u, page + 1));
  const links: string[] = [];
  for (let n = Math.max(1, page - 2); n <= Math.min(totalPages, page + 2); n++) links.push(n === page ? "[" + n + "]" : String(n));
  console.log("  页码", links.join(" "));
  console.log("  首页", pageUrl(u, 1), "末页", pageUrl(u, totalPages));
}

pager("https://shop.example.com/products?category=shoes&page=3&sort=price", 9);
pager("https://shop.example.com/products?category=shoes", 9);
pager("https://shop.example.com/products?page=9&q=red+shoes", 9);
pager("https://shop.example.com/products?page=abc", 2);
pager("https://shop.example.com/products?page=0&page=5", 5);

// Link header: a format like rel="next".
function linkHeader(address: string, page: number, total: number): string {
  const u = new URL(address);
  const parts: string[] = [];
  const add = (n: number, rel: string): void => {
    u.searchParams.set("page", String(n));
    parts.push("<" + u.href + '>; rel="' + rel + '"');
  };
  if (page > 1) add(page - 1, "prev");
  if (page < total) add(page + 1, "next");
  add(total, "last");
  return parts.join(", ");
}
console.log(linkHeader("https://api.example.com/items?per_page=50", 2, 4));
console.log(linkHeader("https://api.example.com/items?per_page=50&page=4", 4, 4));

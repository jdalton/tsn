// Tests relative URLs with only a query or fragment: ?x replaces the query and drops the fragment, #y replaces only the fragment, and an empty string keeps the query and drops the fragment.
const base = "http://example.com/search/results?q=cats&page=2#item5";

function show(label: string, rel: string): void {
  const u = new URL(rel, base);
  console.log(label, "|", u.pathname, "|", u.search, "|", u.hash);
}

show("换查询", "?q=dogs");
show("换片段", "#item9");
show("空查询", "?");
show("空片段", "#");
show("空串", "");
show("都换", "?q=birds#top");
show("换文件", "detail");
show("换文件带查询", "detail?id=7");

// Pagination: change only page in the current URL.
function pageLink(current: string, page: number): string {
  const u = new URL(current);
  return new URL("?q=" + (u.searchParams.get("q") ?? "") + "&page=" + page, current).href;
}
for (let p = 1; p <= 3; p++) console.log(pageLink(base, p));

// A URL object as the base works too.
const baseUrl = new URL(base);
console.log(new URL("#end", baseUrl).href);
console.log(new URL("../other?x=1", baseUrl).href);

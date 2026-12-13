// Tests passing URL around between functions: as an argument, as a return value, into an array to sort, and using href as a Map key.
function parseAll(list: string[]): URL[] {
  const out: URL[] = [];
  for (const s of list) {
    const u = URL.parse(s);
    if (u !== null) out.push(u);
  }
  return out;
}

function withPath(u: URL, path: string): URL {
  const copy = new URL(u.href);
  copy.pathname = path;
  return copy;
}

function longest(urls: URL[]): URL | null {
  let best: URL | null = null;
  for (const u of urls) if (best === null || u.href.length > best.href.length) best = u;
  return best;
}

const urls = parseAll(["https://b.example/2", "nope", "https://a.example/1?x=1", "https://c.example/3/long/path", "also nope", "https://a.example/0"]);
console.log(urls.length);

const sorted = urls.slice().sort((x, y) => (x.href < y.href ? -1 : x.href > y.href ? 1 : 0));
for (const u of sorted) console.log(u.href);
console.log(urls[0].href, sorted[0].href);

const l = longest(urls);
console.log(l === null ? "无" : l.host, longest([]) === null);

const moved = withPath(urls[0], "/moved");
console.log(moved.href, urls[0].href, moved === urls[0]);

// Use href as a key to record visit counts.
const visits = new Map<string, number>();
function visit(u: URL): number {
  const n = (visits.get(u.href) ?? 0) + 1;
  visits.set(u.href, n);
  return n;
}
visit(urls[0]);
visit(new URL("https://b.example/2"));
visit(urls[1]);
console.log(visit(new URL("HTTPS://B.EXAMPLE/2")), visits.size);

// Used in a callback.
const hosts = urls.map((u) => u.hostname);
const secure = urls.filter((u) => u.protocol === "https:").length;
const withQuery = urls.find((u) => u.search !== "");
console.log(hosts.join(","), secure, withQuery === undefined ? "无" : withQuery.search);

// A closure captures a URL.
function counter(base: URL): () => string {
  let n = 0;
  return () => {
    n++;
    base.searchParams.set("n", String(n));
    return base.href;
  };
}
const next = counter(new URL("http://h/c"));
next();
next();
console.log(next());

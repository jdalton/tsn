// Tests a small router: compare the request URL's path against patterns in the routing table segment by segment and extract path and query parameters.
class Route {
  pattern: string[];
  name: string;
  constructor(name: string, pattern: string) {
    this.name = name;
    this.pattern = pattern.split("/").filter((s) => s !== "");
  }
}

class Match {
  route: string;
  params: Map<string, string>;
  constructor(route: string, params: Map<string, string>) {
    this.route = route;
    this.params = params;
  }
}

const routes = [new Route("home", "/"), new Route("users", "/users"), new Route("user", "/users/:id"), new Route("post", "/users/:id/posts/:slug"), new Route("files", "/files/:name")];

function decode(seg: string): string {
  // %XX in a segment is decoded via URLSearchParams.
  return new URLSearchParams("v=" + seg.split("+").join("%2B")).get("v") ?? seg;
}

function match(address: string): Match | null {
  const u = new URL(address, "http://localhost");
  const segs = u.pathname.split("/").filter((s) => s !== "");
  for (const r of routes) {
    if (r.pattern.length !== segs.length) continue;
    const params = new Map<string, string>();
    let ok = true;
    for (let i = 0; i < segs.length; i++) {
      const pat = r.pattern[i];
      if (pat.startsWith(":")) params.set(pat.slice(1), decode(segs[i]));
      else if (pat !== segs[i]) ok = false;
    }
    if (!ok) continue;
    for (const [k, v] of u.searchParams) params.set("?" + k, v);
    return new Match(r.name, params);
  }
  return null;
}

const requests = ["/", "/users", "/users/42", "/users/42/posts/hello-world?draft=1&lang=zh", "/users/../users/7", "/files/my%20report%2Bfinal.pdf", "/files/a/b", "/nothing/here", "//other.example/users/9", "/users/42/?tab=info#bio"];
for (const req of requests) {
  const m = match(req);
  if (m === null) {
    console.log(req, "=> 404");
    continue;
  }
  const parts: string[] = [];
  for (const [k, v] of m.params) parts.push(k + "=" + v);
  console.log(req, "=>", m.route, parts.join(" "));
}

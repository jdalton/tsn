// Tests storing URL in class fields, arrays, and Map: a small API client that builds each endpoint's address from a base URL.
class ApiClient {
  base: URL;
  history: URL[] = [];
  byName: Map<string, URL> = new Map();

  constructor(base: string) {
    this.base = new URL(base);
  }

  endpoint(name: string, path: string, query: Record<string, string>): URL {
    const u = new URL(path, this.base);
    for (const key of Object.keys(query)) u.searchParams.set(key, query[key]);
    this.history.push(u);
    this.byName.set(name, u);
    return u;
  }

  find(name: string): URL | undefined {
    return this.byName.get(name);
  }

  hosts(): string {
    return this.history.map((u) => u.host).join(",");
  }
}

const api = new ApiClient("https://api.example.com/v2/");
const users = api.endpoint("users", "users", { limit: "10", order: "name" });
const one = api.endpoint("user", "users/42", {});
const search = api.endpoint("search", "/search", { q: "a b" });
console.log(users.href);
console.log(one.href);
console.log(search.href);
console.log(api.history.length, api.hosts());

const found = api.find("user");
console.log(found === one, found === undefined ? "没有" : found.pathname);
console.log(api.find("missing") === undefined);

// What is stored is the same object: after modification it changes no matter which side you look from.
users.searchParams.set("limit", "50");
console.log(api.history[0].search, api.find("users")?.search);

// Nullable fields.
class Page {
  self: URL;
  next: URL | null = null;
  constructor(address: string) {
    this.self = new URL(address);
  }
  link(n: number): void {
    const u = new URL(this.self);
    u.searchParams.set("page", String(n));
    this.next = u;
  }
}
const page = new Page("https://example.com/feed?page=1");
console.log(page.next === null);
page.link(2);
console.log(page.next === null ? "无" : page.next.href, page.self.href);

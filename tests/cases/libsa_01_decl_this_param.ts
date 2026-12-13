interface Router { name: string; match(method: string, path: string): string }
function match<R extends Router>(this: R, method: string, path: string): string {
  const name = this.name;
  const m = (method: string, path: string) => `${name}:${method}:${path}:fast`;
  this.match = m;
  return `${name}:${method}:${path}:first`;
}
class RX implements Router {
  name = "rx";
  match: typeof match<Router> = match;
}
class Smart implements Router {
  name = "smart";
  r: Router;
  constructor(r: Router) { this.r = r; }
  match(method: string, path: string): string {
    const res = this.r.match(method, path);
    this.match = this.r.match.bind(this.r);
    return "smart(" + res + ")";
  }
}
const r = new RX();
const s = new Smart(r);
console.log(s.match("GET", "/a"));
console.log(s.match("GET", "/b"));
console.log(r.match("GET", "/c"));
const other = { name: "other", match: r.match };
console.log(other.match("GET", "/d"));

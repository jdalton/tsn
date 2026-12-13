interface Router { name: string; match(method: string, path: string): string }
class RX implements Router {
  name = "rx";
  match = (method: string, path: string): string => {
    const m = (method: string, path: string) => `fast:${method}:${path}`;
    this.match = m;
    return `first:${method}:${path}`;
  };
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
function viaIface(r: Router, i: number): string { return r.match("GET", "/" + i); }
const r = new RX();
const s = new Smart(r);
console.log(viaIface(s, 1));
console.log(viaIface(s, 2));
console.log(r.match("GET", "/c"));
const rs: Router[] = [new RX(), s];
for (const x of rs) console.log(x.name, x.match("P", "/x"));

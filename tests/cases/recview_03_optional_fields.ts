// Optional fields of a viewed struct: an absent field is not a key of the dictionary; giving it a value through the struct or the
// dictionary makes it one (in key order when no later key is present).
type Cfg = { host: string; port?: number; path?: string };
function keys(r: Record<string, string | number | undefined>): string {
  return Object.keys(r).join(",") + " " + JSON.stringify(r);
}
const c: Cfg = { host: "h" };
const r: Record<string, string | number | undefined> = c;
console.log(keys(r), "port" in r, r.port);
c.port = 80;
console.log(keys(r), "port" in r, r.port);
r.path = "/p";
console.log(keys(r), c.path);
r.port = 81;
console.log(c.port, keys(r));

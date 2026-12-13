// Object.assign({}, struct sources...) stored into a dynamic value and then written through it: Node builds a plain object with
// the sources' keys in order, so new properties can be added and JSON follows the sources' key order.
type Opts = { version: string; explicit?: boolean; indent?: number };
const defaults: Opts = { version: "1.2", explicit: false };
function make(o?: Opts): any {
  let r: any;
  r = Object.assign({}, defaults, o);
  return r;
}
const a = make();
a.version = "1.1";
a.extra = [1, 2];
console.log(JSON.stringify(a), Object.keys(a).join(","));
const b = make({ version: "next", indent: 4 });
b.explicit = true;
console.log(JSON.stringify(b), "indent" in b, b.indent);
const c: unknown = Object.assign({}, defaults, { version: "x", indent: 2 });
console.log(JSON.stringify(c), Object.keys(c as object).length);

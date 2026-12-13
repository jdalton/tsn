// JSON.parse(s) as T: when T is a discriminated union (a union group's struct), decode by the discriminant field (previously it stopped saying "not supported yet")
type Ev = { type: "click"; x: number; y: number } | { type: "key"; key: string } | { type: "scroll"; dy: number; smooth?: boolean };
const evs = JSON.parse('[{"type":"click","x":1,"y":2},{"type":"key","key":"a"},{"type":"scroll","dy":-3},{"type":"scroll","dy":4,"smooth":true}]') as Ev[];
for (const e of evs) {
  switch (e.type) {
    case "click": console.log("click", e.x + e.y); break;
    case "key": console.log("key", e.key.toUpperCase()); break;
    case "scroll": console.log("scroll", e.dy, e.smooth === undefined ? "-" : e.smooth); break;
  }
}
const one = JSON.parse('{"type":"key","key":"z"}') as Ev;
console.log(one.type, one.type === "key" ? one.key : "");

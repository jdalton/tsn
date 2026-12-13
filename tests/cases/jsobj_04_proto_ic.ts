// Prototype inline cache (rt/tsn_obj.h): inherited reads at one site stay right while prototypes change — a key added on a
// nearer prototype (shadowing), a key deleted from the holder, setPrototypeOf on a prototype, an attribute change, a getter.
const base: any = { greet: "hello", n: 1 };
const mid: any = Object.create(base);
mid.m = 2;
const objs: any[] = [];
for (let i = 0; i < 4; i++) {
  const o: any = Object.create(mid);
  o.id = i;
  objs.push(o);
}
function readAll(label: string): void {
  const out: string[] = [];
  for (const o of objs) out.push(String(o.greet) + "/" + String(o.n) + "/" + String(o.m));
  console.log(label, out.join(" "));
}
readAll("start");
readAll("again");
mid.greet = "shadowed";          // a nearer prototype gains the key
readAll("shadow");
delete mid.greet;
readAll("unshadow");
base.n = 5;                      // a value change in place
readAll("value");
delete base.n;
readAll("deleted");
base.n = 6;                      // re-added at another position
readAll("readded");
const other: any = { greet: "other", n: 9 };
Object.setPrototypeOf(mid, other); // the chain itself changes
readAll("reproto");
Object.defineProperty(other, "greet", { get: () => "from getter", configurable: true });
readAll("getter");
Object.defineProperty(other, "greet", { value: "data again", writable: true, enumerable: true, configurable: true });
readAll("data");
// many receivers of different shapes at one site, each with a prototype
const ps: any[] = [];
for (let i = 0; i < 6; i++) {
  const p: any = { v: "p" + i };
  const c: any = Object.create(p);
  if (i % 2) c.extra = i;
  ps.push(c);
}
let acc = "";
for (let r = 0; r < 3; r++) for (const c of ps) acc += c.v;
console.log(acc);
// a computed key at one site
const keys = ["greet", "n", "m", "id", "none"];
for (const k of keys) console.log(k, objs[0][k]);
